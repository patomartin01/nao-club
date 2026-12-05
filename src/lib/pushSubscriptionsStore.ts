import { supabase } from '@/lib/supabase';

export interface PushSubscriptionRecord {
  subscription: any;
  userId: string;
  device?: string;
  updatedAt: string;
}

declare global {
  // eslint-disable-next-line no-var
  var __nao_push_subscriptions: Map<string, PushSubscriptionRecord> | undefined;
}

if (!global.__nao_push_subscriptions) {
  global.__nao_push_subscriptions = new Map<string, PushSubscriptionRecord>();
}

export const subscriptionsStore = global.__nao_push_subscriptions;

/**
 * Guarda o actualiza una suscripción Push en Supabase con fallback a memoria local
 */
export async function savePushSubscription(
  subscription: any,
  userId: string = 'anonymous',
  device: string = 'unknown'
): Promise<void> {
  const endpoint = subscription?.endpoint;
  if (!endpoint) return;

  // 1. Guardar en memoria de la instancia local
  subscriptionsStore.set(endpoint, {
    subscription,
    userId,
    device,
    updatedAt: new Date().toISOString()
  });

  // 2. Persistir en Supabase
  try {
    const p256dh = subscription?.keys?.p256dh || null;
    const authKey = subscription?.keys?.auth || null;

    const { error } = await supabase
      .from('push_subscriptions')
      .upsert(
        {
          endpoint,
          user_id: userId,
          device,
          p256dh,
          auth_key: authKey,
          subscription_json: subscription,
          updated_at: new Date().toISOString()
        },
        { onConflict: 'endpoint' }
      );

    if (error) {
      console.warn('[PushStore] Advertencia al persistir en Supabase (usando memoria):', error.message);
    }
  } catch (err) {
    console.warn('[PushStore] Supabase no disponible temporalmente, suscripción guardada en memoria.');
  }
}

/**
 * Obtiene las suscripciones activas desde Supabase combinadas con memoria
 */
export async function getActiveSubscriptions(targetUserId?: string): Promise<any[]> {
  const subsMap = new Map<string, any>();

  // 1. Cargar desde Supabase
  try {
    let query = supabase.from('push_subscriptions').select('endpoint, subscription_json, user_id');
    if (targetUserId) {
      query = query.eq('user_id', targetUserId);
    }

    const { data, error } = await query;
    if (!error && Array.isArray(data)) {
      data.forEach((row) => {
        if (row.subscription_json && row.subscription_json.endpoint) {
          subsMap.set(row.subscription_json.endpoint, row.subscription_json);
        }
      });
    }
  } catch (err) {
    console.warn('[PushStore] Error leyendo de Supabase, recurriendo a memoria local.');
  }

  // 2. Complementar con suscripciones locales en memoria
  subscriptionsStore.forEach((entry) => {
    if (!targetUserId || entry.userId === targetUserId) {
      if (entry.subscription && entry.subscription.endpoint) {
        subsMap.set(entry.subscription.endpoint, entry.subscription);
      }
    }
  });

  return Array.from(subsMap.values());
}

/**
 * Elimina una suscripción inválida o expirada (410 Gone / 404)
 */
export async function removePushSubscription(endpoint: string): Promise<void> {
  subscriptionsStore.delete(endpoint);
  try {
    await supabase.from('push_subscriptions').delete().eq('endpoint', endpoint);
  } catch {
    // Ignorar errores al limpiar endpoint expirado
  }
}
