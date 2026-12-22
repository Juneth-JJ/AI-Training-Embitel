"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ApiClientError, getProduct } from "@/lib/api";
import { formatPrice } from "@/lib/format-price";
import type { Product } from "@/types/api";
import { ProductImage } from "./product-image";
import { ProductPurchaseControls } from "./product-purchase-controls";
import { SiteHeader } from "./site-header";
import styles from "./product-details.module.css";

type ProductState =
  | { status: "loading"; productId: string }
  | { status: "success"; productId: string; product: Product }
  | {
      status: "error";
      productId: string;
      message: string;
      notFound: boolean;
    };

interface ProductDetailsProps {
  productId: string;
}

export function ProductDetails({ productId }: ProductDetailsProps) {
  const [requestVersion, setRequestVersion] = useState(0);
  const [productState, setProductState] = useState<ProductState>({
    status: "loading",
    productId,
  });

  useEffect(() => {
    const controller = new AbortController();

    getProduct(productId, controller.signal)
      .then((product) =>
        setProductState({ status: "success", productId, product }),
      )
      .catch((error: unknown) => {
        if (controller.signal.aborted) {
          return;
        }

        const notFound =
          error instanceof ApiClientError && error.status === 404;
        const message =
          error instanceof Error
            ? error.message
            : "Product details could not be loaded. Please try again.";

        setProductState({ status: "error", productId, message, notFound });
      });

    return () => controller.abort();
  }, [productId, requestVersion]);

  const currentState =
    productState.productId === productId
      ? productState
      : { status: "loading" as const, productId };

  return (
    <div className={styles.page}>
      <SiteHeader />
      <main id="main-content" className={styles.main} tabIndex={-1}>
        <Link className={styles.backLink} href="/#collection">
          <span aria-hidden="true">←</span>
          Back to the collection
        </Link>

        {currentState.status === "loading" && (
          <div className={styles.message} role="status" aria-live="polite">
            <span className={styles.spinner} aria-hidden="true" />
            Loading product details...
          </div>
        )}

        {currentState.status === "error" && (
          <section
            className={styles.messagePanel}
            role={currentState.notFound ? "status" : "alert"}
          >
            <p className={styles.eyebrow}>
              {currentState.notFound ? "PRODUCT NOT FOUND" : "A MOMENT, PLEASE"}
            </p>
            <h1>
              {currentState.notFound
                ? "This piece is no longer here."
                : "We couldn’t load these details."}
            </h1>
            <p>{currentState.message}</p>
            {!currentState.notFound && (
              <button
                className={styles.retryButton}
                onClick={() => {
                  setProductState({ status: "loading", productId });
                  setRequestVersion((version) => version + 1);
                }}
                type="button"
              >
                Try again
              </button>
            )}
          </section>
        )}

        {currentState.status === "success" && (
          <ProductOverview product={currentState.product} />
        )}
      </main>
    </div>
  );
}

function ProductOverview({ product }: { product: Product }) {
  const inStock = product.stock > 0;

  return (
    <article className={styles.product}>
      <div className={styles.imagePanel}>
        <ProductImage
          alt={product.name}
          imageUrl={product.imageUrl}
          variant="detail"
        />
      </div>
      <div className={styles.productInfo}>
        <p className={styles.eyebrow}>{product.category}</p>
        <h1>{product.name}</h1>
        <p className={styles.price}>{formatPrice(product.price)}</p>
        <div
          className={inStock ? styles.inStock : styles.outOfStock}
          role="status"
        >
          <span aria-hidden="true" />
          {inStock
            ? `${product.stock} ${product.stock === 1 ? "item" : "items"} available`
            : "Out of stock"}
        </div>
        <ProductPurchaseControls product={product} />
        <div className={styles.divider} />
        <h2>About this piece</h2>
        <p className={styles.description}>{product.description}</p>
      </div>
    </article>
  );
}
