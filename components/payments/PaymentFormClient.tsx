'use client';

import { initiatePayment } from "@/actions/checkout";
import { useRef, useState } from "react";

interface PaymentProvider {
  id: string;
  name: string;
  code: string;
  is_active: boolean;
  logo: string | null;
}

interface PaymentFormClientProps {
  orderId: string;
  initialProviders: PaymentProvider[];
  fetchError: string | null;
}

export default function PaymentFormClient({ orderId, initialProviders, fetchError }: PaymentFormClientProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(fetchError);
  // Verrou synchrone : un double clic part avant que le bouton désactivé ne soit rendu.
  // L'API refuse aussi un second paiement (verrou sur la commande, 409 already_paid).
  const submitting = useRef(false);

  const handleSubmit = async (formData: FormData) => {
    if (submitting.current) return;
    submitting.current = true;
    setLoading(true);
    setError(null);

    formData.append("orderId", orderId);

    try {
      const result = await initiatePayment(formData);
      if (result?.error) {
        setError(result.error);
        setLoading(false);
        submitting.current = false;
      }
    } catch (err) {
      // Redirection de Next.js (succès) : on laisse passer, le verrou reste fermé
      if ((err as { digest?: string })?.digest?.startsWith("NEXT_REDIRECT")) throw err;
      setError("Payment could not be started. You have not been charged. Please try again.");
      setLoading(false);
      submitting.current = false;
    }
  };

  return (
    <form action={handleSubmit} className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <label className="text-xs font-bold text-neutral-500 uppercase tracking-wider">
          Select Payment Method
        </label>

        <div className="flex flex-col gap-2.5">
          {initialProviders.map((provider, index) => (
            <label
              key={provider.id}
              className="flex items-center gap-3 p-4 rounded-xl border border-neutral-200 cursor-pointer hover:border-black transition-colors"
            >
              <input
                type="radio"
                name="payment_method"
                value={provider.code}
                defaultChecked={index === 0}
                className="accent-black"
              />
              <span className="text-sm font-semibold text-neutral-800">{provider.name}</span>
            </label>
          ))}
          {initialProviders.length === 0 && (
            <p className="text-sm text-red-500">No active payment methods available.</p>
          )}
        </div>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-600 text-sm rounded-md">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={loading || initialProviders.length === 0}
        className="btn btn-primary btn-lg btn-block"
      >
        {loading ? "Processing payment..." : "Pay Now"}
      </button>
    </form>
  );
}
