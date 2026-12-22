import { Suspense } from "react";
import { OrderConfirmation } from "@/components/order-confirmation";
import styles from "./page.module.css";

interface OrderPageProps {
  params: Promise<{ id: string }>;
}

export default function OrderPage({ params }: OrderPageProps) {
  return (
    <Suspense
      fallback={
        <main id="main-content" className={styles.loading} tabIndex={-1}>
          <p>Opening your order...</p>
        </main>
      }
    >
      <ResolvedOrderPage params={params} />
    </Suspense>
  );
}

async function ResolvedOrderPage({ params }: OrderPageProps) {
  const { id } = await params;
  return <OrderConfirmation orderId={id} />;
}
