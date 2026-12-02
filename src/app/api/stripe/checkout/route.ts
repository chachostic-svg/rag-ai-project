import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { PRO_PRICE_USD_CENTS } from '@/lib/tutorCurriculum';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const userId = String(body?.userId || '').trim();

    if (!userId) {
      return NextResponse.json({ ok: false, error: 'Не передан userId.' }, { status: 400 });
    }

    const stripeSecretKey = process.env.STRIPE_SECRET_KEY?.trim();
    if (!stripeSecretKey) {
      return NextResponse.json(
        {
          ok: false,
          missingStripeKey: true,
          error:
            'Для реальной оплаты через Stripe необходимо добавить STRIPE_SECRET_KEY в переменные окружения (.env.local и Vercel).',
        },
        { status: 503 }
      );
    }

    const stripe = new Stripe(stripeSecretKey);
    const stripePriceId = process.env.STRIPE_PRICE_ID?.trim();
    const origin =
      req.headers.get('origin') ||
      process.env.NEXT_PUBLIC_APP_URL ||
      'http://localhost:3000';

    const lineItems = stripePriceId
      ? [{ price: stripePriceId, quantity: 1 }]
      : [
          {
            price_data: {
              currency: 'usd',
              product_data: {
                name: 'LinguaSky AI Tutor — Pro Подписка',
                description:
                  'Безлимитная практика по всем 7 языкам: проверка произношения, Speaking, Listening и детальный разбор Writing.',
              },
              unit_amount: PRO_PRICE_USD_CENTS,
              recurring: {
                interval: 'month' as const,
              },
            },
            quantity: 1,
          },
        ];

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      line_items: lineItems,
      metadata: {
        userId,
      },
      success_url: `${origin}/tutor?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/tutor?checkout=cancel`,
    });

    return NextResponse.json({
      ok: true,
      url: session.url,
      sessionId: session.id,
    });
  } catch (err) {
    console.error('Stripe checkout error:', err);
    const message = err instanceof Error ? err.message : 'Ошибка создания платежной сессии Stripe.';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
