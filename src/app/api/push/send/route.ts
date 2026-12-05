import { NextResponse } from 'next/server';
import { setVapidDetails, sendNotification } from 'web-push';
import { getActiveSubscriptions, removePushSubscription } from '@/lib/pushSubscriptionsStore';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    // 1. Verificación básica de autorización del cliente / app
    const authHeader = request.headers.get('authorization') || '';
    const cronSecret = process.env.CRON_SECRET || process.env.PUSH_API_SECRET;
    
    // Si hay un secreto de servidor configurado, validarlo (si no está configurado, permitir solicitudes internas con origin matching)
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      const origin = request.headers.get('origin') || request.headers.get('referer') || '';
      const isAllowedOrigin = origin.includes('nao-club') || origin.includes('localhost') || origin.includes('127.0.0.1');
      if (!isAllowedOrigin) {
        return NextResponse.json({ error: 'Unauthorized push trigger' }, { status: 401 });
      }
    }

    const body = await request.json();
    const { subscription, userId, payload } = body;

    const vapidPublic = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    const vapidPrivate = process.env.VAPID_PRIVATE_KEY;
    const vapidSubject = process.env.VAPID_SUBJECT || 'mailto:admin@nao.club';

    if (!vapidPublic || !vapidPrivate) {
      console.warn('[NAO Push] VAPID keys no configuradas en entorno.');
      return NextResponse.json({ 
        error: 'Push service not configured on server (Missing VAPID keys)' 
      }, { status: 503 });
    }

    setVapidDetails(vapidSubject, vapidPublic, vapidPrivate);

    // Sanitización de payload para evitar inyección de contenido malicioso
    const cleanTitle = typeof payload?.title === 'string' ? payload.title.slice(0, 100) : 'NAO Moto Club';
    const cleanBody = typeof payload?.body === 'string' ? payload.body.slice(0, 250) : 'Tienes una nueva actualización.';
    const cleanUrl = typeof payload?.url === 'string' && (payload.url.startsWith('/') || payload.url.startsWith('https://')) 
      ? payload.url 
      : '/';

    const messagePayload = JSON.stringify({
      title: cleanTitle,
      body: cleanBody,
      icon: payload?.icon || '/apple-icon',
      badge: payload?.badge || '/favicon.svg',
      url: cleanUrl
    });

    // 2. Si se envía a una suscripción individual directa
    if (subscription && subscription.endpoint) {
      try {
        await sendNotification(subscription, messagePayload);
        return NextResponse.json({ success: true, count: 1 });
      } catch (err: any) {
        if (err.statusCode === 410 || err.statusCode === 404) {
          await removePushSubscription(subscription.endpoint);
        }
        return NextResponse.json({ error: 'Push delivery failed', details: err.message }, { status: 400 });
      }
    }

    // 3. Obtener suscripciones persistidas de Supabase y memoria
    const targetSubscriptions = await getActiveSubscriptions(userId);

    if (targetSubscriptions.length === 0) {
      return NextResponse.json({ success: true, count: 0, message: 'No active subscriptions found' });
    }

    // 4. Envío con limpieza automática de tokens expirados
    const results = await Promise.allSettled(
      targetSubscriptions.map(async (sub) => {
        try {
          return await sendNotification(sub, messagePayload);
        } catch (err: any) {
          if (err.statusCode === 410 || err.statusCode === 404) {
            await removePushSubscription(sub.endpoint);
          }
          throw err;
        }
      })
    );

    let delivered = 0;
    results.forEach((res) => {
      if (res.status === 'fulfilled') delivered++;
    });

    return NextResponse.json({
      success: true,
      delivered,
      totalTargets: targetSubscriptions.length
    });
  } catch (err: any) {
    console.error('[NAO Push Send Error]:', err);
    return NextResponse.json({ error: err.message || 'Error enviando notificación' }, { status: 500 });
  }
}
