import { NextResponse } from 'next/server';
import { savePushSubscription, subscriptionsStore } from '@/lib/pushSubscriptionsStore';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    totalLocalSubscriptions: subscriptionsStore.size,
    service: 'NAO Web Push Subscription Endpoint'
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { subscription, userId = 'anonymous', device = 'unknown' } = body;

    if (!subscription || !subscription.endpoint) {
      return NextResponse.json({ error: 'Subscription endpoint is required' }, { status: 400 });
    }

    // Persistir de forma segura y duradera
    await savePushSubscription(subscription, userId, device);

    return NextResponse.json({
      success: true,
      registered: true
    });
  } catch (err: any) {
    console.error('[NAO Push Subscribe Error]:', err);
    return NextResponse.json({ error: err.message || 'Error registrando suscripción' }, { status: 500 });
  }
}
