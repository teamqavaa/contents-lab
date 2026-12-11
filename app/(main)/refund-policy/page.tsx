import type { Metadata } from 'next';
import Link from 'next/link';

import { REFUND_WINDOW_DAYS, SUPPORT_EMAIL } from '@/lib/refundPolicy';

export const metadata: Metadata = {
  title: 'Refund policy',
  description: `Ignite courses come with a ${REFUND_WINDOW_DAYS}-day money-back guarantee. Learn how to request a refund.`,
};

// Politique de remboursement (lien depuis la page du cours, la page de paiement et le pied de page)
export default function RefundPolicyPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-16 pt-28 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight text-neutral-900 sm:text-4xl">Refund policy</h1>
      <p className="mt-3 text-neutral-600">
        Every Ignite course comes with a {REFUND_WINDOW_DAYS}-day money-back guarantee.
      </p>

      <div className="mt-8 flex flex-col gap-8 text-sm leading-relaxed text-neutral-700">
        <section>
          <h2 className="mb-2 text-lg font-bold text-neutral-900">Full refund within {REFUND_WINDOW_DAYS} days</h2>
          <p>
            If a course is not right for you, you can ask for a full refund within {REFUND_WINDOW_DAYS} days
            of your purchase, for any reason. The amount you paid is refunded to your original payment method.
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-bold text-neutral-900">How to request a refund</h2>
          <p>
            Email <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold text-[#4f3fd6] underline">{SUPPORT_EMAIL}</a>{' '}
            from the address of your Ignite account, with your order number (shown on the payment page and in your
            confirmation email) and the course concerned. We reply within 5 business days.
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-bold text-neutral-900">After a refund</h2>
          <p>
            Your access to the refunded course ends once the refund is processed. Your other courses are not affected.
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-bold text-neutral-900">Declined or cancelled payments</h2>
          <p>
            If a payment is declined or cancelled, you are not charged and you are not enrolled. You can try again
            from your cart; an order is only ever charged once, even if you click <em>Pay</em> several times.
          </p>
        </section>
      </div>

      <Link href="/courses" className="btn btn-dark mt-10">
        Browse courses
      </Link>
    </main>
  );
}
