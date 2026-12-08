import type { Metadata } from "next";
import CartPage from "@/components/carts/CartPage";

// Page privée (session requise) : hors des moteurs de recherche
export const metadata: Metadata = {
  title: "Your cart",
  robots: { index: false, follow: false },
};

export default function CartsPage() {
  return (
    <>
      <CartPage/>
    </>
  );
}