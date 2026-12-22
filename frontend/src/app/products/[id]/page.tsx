import { Suspense } from "react";
import { ProductDetails } from "@/components/product-details";
import styles from "./page.module.css";

interface ProductPageProps {
  params: Promise<{ id: string }>;
}

export default function ProductPage({ params }: ProductPageProps) {
  return (
    <Suspense
      fallback={
        <main id="main-content" className={styles.loading} tabIndex={-1}>
          <p>Opening product...</p>
        </main>
      }
    >
      <ResolvedProductPage params={params} />
    </Suspense>
  );
}

async function ResolvedProductPage({ params }: ProductPageProps) {
  const { id } = await params;
  return <ProductDetails productId={id} />;
}
