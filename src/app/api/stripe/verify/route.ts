import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { upgradeTutorProfileToPro } from '@/lib/neonDb';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get('session_id')?.trim();
    const userId = searchParams.get('userId')?.trim();

    if (!sessionId || !userId) {
      return NextResponse.json(
        { ok: false, error: 'Отсутствуют session_id или userId.' },
        { status: 400 }
      );
    }

    const stripeSecretKey = process.env.STRIPE_SECRET_KEY?.trim();
    if (!stripeSecretKey) {
      return NextResponse.json(
        { ok: false, error: 'Не настроен STRIPE_SECRET_KEY.' },
        { status: 503 }
      );
    }

    const stripe = new Stripe(stripeSecretKey);
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.payment_status !== 'paid' && session.status !== 'complete') {
      return NextResponse.json(
        { ok: false, error: 'Оплата ещё не завершена.' },
        { status: 402 }
      );
    }

    const targetUserId = session.metadata?.userId || userId;
    const profile = await upgradeTutorProfileToPro(
      targetUserId,
      typeof session.customer === 'string' ? session.customer : null,
      typeof session.subscription === 'string' ? session.subscription : null
    );

    return NextResponse.json({
      ok: true,
      profile,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Ошибка проверки оплаты Stripe.';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
