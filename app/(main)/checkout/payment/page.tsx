import type { Metadata } from "next";
import PaymentForm from "@/components/payments/PaymentForm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { coursePricing, formatPrice } from "@/lib/price";
import { REFUND_POLICY_PATH, REFUND_POLICY_SUMMARY } from "@/lib/refundPolicy";

interface OrderItem {
  id: string;
  price_paid: string;
  course?: { title?: string; price?: string; discount_price?: string };
}

// Page privée (session requise) : hors des moteurs de recherche
export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false, follow: false },
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

interface PageProps {
  searchParams: Promise<{ orderId?: string }>;
}

export default async function PaymentPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const orderId = params.orderId;

  if (!orderId) {
    redirect("/carts");
  }

  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;

  if (!accessToken) {
    redirect("/login");
  }

  const res = await fetch(`${API_BASE_URL}/orders/${orderId}/`, {
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${accessToken}`,
      "Cookie": `access_token=${accessToken}`,
    },
    cache: "no-store",
  });

  if (!res.ok) {
    redirect("/carts?error=order_not_found");
  }

  const order: {
    id: string;
    status?: string;
    items: OrderItem[];
    total_amount: string;
    discount_amount?: string;
    discount_code_snapshot?: string;
  } = await res.json();

  // Commande déjà payée (retour arrière, lien rouvert) : confirmation, jamais un second paiement
  if (order.status === "PAID") {
    redirect(`/qavaa?order_id=${order.id}`);
  }
  if (order.status === "CANCELLED" || order.status === "REFUNDED") {
    redirect("/carts");
  }
  // Paiement refusé ou annulé chez le prestataire : la commande peut être retentée (courses-api)
  const previousAttemptFailed = order.status === "FAILED";

  return (
    <div className="min-h-screen flex flex-col justify-center items-center p-4 sm:p-6 relative">
      {/* Bouton Back to Home en haut à gauche */}
      <div className="absolute top-6 left-6 sm:top-8 sm:left-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-blue-400 hover:text-neutral-900 transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
          </svg>
          Back to home
        </Link>
      </div>

      <div className="w-full max-w-4xl p-6 sm:p-8 bg-white ">
        <h1 className="text-2xl font-bold mb-8 text-neutral-900 tracking-tight">Complete Your Payment</h1>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          {/* Colonne de gauche : Informations de la commande */}
          <div className="flex flex-col gap-6">
            <div className="bg-neutral-50 p-6 rounded-xl border border-neutral-100 flex flex-col gap-3.5">
              <h2 className="text-base font-semibold text-neutral-900">Order Summary</h2>
              <div className="flex justify-between text-sm text-neutral-600">
                <span>Order ID</span>
                <span className="font-mono font-medium text-neutral-800">#{order.id.slice(0, 8)}</span>
              </div>
              <ul className="flex flex-col gap-2.5">
                {order.items.map((item) => {
                  // Prix facturé = price_paid figé par courses-api. Avec un code promo, price_paid l'inclut déjà :
                  // on affiche alors le prix du cours et la ligne « Promo code » séparément (comme dans le panier).
                  // Prix barré : même règle que la carte et la page du cours (lib/price.ts).
                  const { current, original, percentOff } = coursePricing(item.course ?? {});
                  const shown = Number(order.discount_amount) > 0 ? current : item.price_paid;
                  return (
                    <li key={item.id} className="flex justify-between gap-4 text-sm">
                      <span className="text-neutral-700">{item.course?.title || "Course"}</span>
                      <span className="flex shrink-0 flex-col items-end">
                        <span className="font-semibold text-neutral-900">{formatPrice(shown, { free: true })}</span>
                        {original && (
                          <span className="text-xs">
                            <span className="text-neutral-400 line-through">{formatPrice(original)}</span>{" "}
                            <span className="font-semibold text-emerald-700">-{percentOff}%</span>
                          </span>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>
              {Number(order.discount_amount) > 0 && (
                <div className="flex justify-between text-sm text-neutral-600">
                  <span>Promo code{order.discount_code_snapshot ? ` (${order.discount_code_snapshot})` : ""}</span>
                  <span className="font-semibold text-emerald-700">−{formatPrice(order.discount_amount)}</span>
                </div>
              )}
              <hr className="border-neutral-200" />
              <div className="flex justify-between items-center">
                <span className="font-semibold text-neutral-700">Total to pay</span>
                <span className="text-2xl font-extrabold text-neutral-900">{formatPrice(order.total_amount)}</span>
              </div>
            </div>
          </div>

          {/* Colonne de droite : Méthodes de paiement et Bouton */}
          <div className="flex flex-col gap-6">
            {/* Formulaire de paiement contenant le bouton */}
            {previousAttemptFailed && (
              <div role="alert" className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                Your previous payment was declined or cancelled. You have not been charged and you are not enrolled.
                You can try again below.
              </div>
            )}
            <PaymentForm orderId={order.id} />
            <div className="flex flex-col gap-2 text-xs text-neutral-500">
              <p>
                You are charged once per order, even if you click <em>Pay Now</em> more than once.
              </p>
              <p>
                {REFUND_POLICY_SUMMARY}{" "}
                <Link href={REFUND_POLICY_PATH} className="font-semibold text-neutral-700 underline">
                  Refund policy
                </Link>
              </p>
              <Link href="/carts" className="font-semibold text-neutral-700 underline">
                Cancel and return to cart
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
