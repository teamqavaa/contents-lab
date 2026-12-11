'use client';

import { useState } from 'react';
import { handleCheckoutAction } from '@/actions/checkout'; // Ajustez le chemin selon votre structure
import { formatPrice } from '@/lib/price';

interface CartSummaryProps {
  /** Somme des prix catalogue (avant remises) */
  listTotal: number;
  /** Total facturé, calculé par courses-api (cart.total_price) */
  totalPrice: string;
}

export default function CartSummary({ listTotal, totalPrice }: CartSummaryProps) {
  const [promoCode, setPromoCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const total = parseFloat(totalPrice) || 0;
  const savings = Math.max(listTotal - total, 0);

  const onCheckoutClick = async () => {
    setIsLoading(true);
    try {
      const result = await handleCheckoutAction();

      // Si l'action serveur retourne un échec explicitement
      if (result && result.success === false) {
        window.location.href = `/carts?error=${encodeURIComponent(result.error || 'order_not_found')}`;
      }
    } catch (error: any) {
      // Si Next.js fait une redirection, il lance une exception spéciale qu'on laisse passer
      if (error?.message === "NEXT_REDIRECT") {
        throw error;
      }
      console.error("Erreur dans onCheckoutClick:", error);
      window.location.href = '/carts?error=order_not_found';
    } finally {
      // S'assure que le bouton se débloque quoiqu'il arrive (si pas de redirection immédiate)
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl p-6 sm:p-8 border border-neutral-200/80 shadow-sm flex flex-col gap-6 sticky top-8">
      <h2 className="text-xl font-bold text-neutral-900 tracking-tight">
        Order summary
      </h2>

      <div className="flex flex-col gap-3.5 text-sm">
        <div className="flex justify-between text-neutral-600">
          <span>Subtotal</span>
          <span className="font-semibold text-neutral-900">{formatPrice(Math.max(listTotal, total))}</span>
        </div>
        <div className="flex justify-between text-neutral-600">
          <span>Discount</span>
          <span className={`font-semibold ${savings > 0 ? 'text-emerald-700' : 'text-neutral-900'}`}>−{formatPrice(savings)}</span>
        </div>
        <div className="flex justify-between text-neutral-600">
          <span>Taxes</span>
          <span className="font-semibold text-neutral-900">{formatPrice(0)}</span>
        </div>
      </div>

      <hr className="border-neutral-100" />

      <div className="flex flex-col gap-2">
        <label className="text-xs font-bold text-neutral-500 uppercase tracking-wider">
          Promo code
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={promoCode}
            onChange={(e) => setPromoCode(e.target.value)}
            placeholder="Enter code"
            className="flex-1 bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5 text-sm text-neutral-800 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-400 transition-colors"
          />
          <button
            type="button"
            className="btn btn-dark"
          >
            Apply
          </button>
        </div>
      </div>

      <hr className="border-neutral-100" />

      <div className="flex justify-between items-center">
        <span className="text-base font-medium text-neutral-600">Total</span>
        <span className="text-2xl font-extrabold text-neutral-900">{formatPrice(total)}</span>
      </div>

      <button
        type="button"
        onClick={onCheckoutClick}
        disabled={isLoading}
        className="btn btn-dark btn-lg btn-block"
      >
        {isLoading ? "Processing..." : "Checkout"}
      </button>
    </div>
  );
}
