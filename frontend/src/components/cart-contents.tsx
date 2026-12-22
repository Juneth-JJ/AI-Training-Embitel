"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "@/context/cart-context";
import { getProducts } from "@/lib/api";
import { formatPrice } from "@/lib/format-price";
import type { Product } from "@/types/api";
import { CartItemRow } from "./cart-item-row";
import { SiteHeader } from "./site-header";
import styles from "./cart-contents.module.css";

type ProductLookupState =
  | { status: "loading"; key: string }
  | { status: "success"; key: string; productsById: Map<string, Product> }
  | { status: "error"; key: string; message: string };

export function CartContents() {
  const { hydrated, items, itemCount, storageAvailable } = useCart();
  const [retryVersion, setRetryVersion] = useState(0);
  const [lookupState, setLookupState] = useState<ProductLookupState>({
    status: "loading",
    key: "",
  });
  const productIdsKey = items.map((item) => item.productId).join(",");

  useEffect(() => {
    if (!hydrated || productIdsKey.length === 0) {
      return;
    }

    const controller = new AbortController();
    getProducts(controller.signal)
      .then((products) => {
        if (!controller.signal.aborted) {
          setLookupState({
            status: "success",
            key: productIdsKey,
            productsById: new Map(
              products.map((product) => [product._id.toLowerCase(), product]),
            ),
          });
        }
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) {
          return;
        }
        setLookupState({
          status: "error",
          key: productIdsKey,
          message:
            error instanceof Error
              ? error.message
              : "Cart products could not be loaded. Please try again.",
        });
      });

    return () => controller.abort();
  }, [hydrated, productIdsKey, retryVersion]);

  const currentLookupState =
    lookupState.key === productIdsKey
      ? lookupState
      : { status: "loading" as const, key: productIdsKey };

  return (
    <div className={styles.page}>
      <SiteHeader />
      <main id="main-content" className={styles.main} tabIndex={-1}>
        <header className={styles.heading}>
          <p className={styles.eyebrow}>YOUR SELECTION</p>
          <h1>Your cart</h1>
          <p>Review your finds and adjust quantities before you go.</p>
        </header>

        {hydrated && !storageAvailable && (
          <p className={styles.storageNotice} role="status">
            Browser storage is unavailable. Your cart will remain available for
            this visit, but may not be saved for next time.
          </p>
        )}

        {!hydrated ? (
          <div className={styles.message} role="status" aria-live="polite">
            <span className={styles.spinner} aria-hidden="true" />
            Loading your cart...
          </div>
        ) : items.length === 0 ? (
          <section className={styles.emptyState}>
            <span className={styles.emptyMark} aria-hidden="true">
              E
            </span>
            <h2>Your cart is taking a little breather.</h2>
            <p>Explore the collection and find something for your everyday.</p>
            <Link className={styles.primaryLink} href="/#collection">
              Browse the collection
            </Link>
          </section>
        ) : currentLookupState.status === "loading" ? (
          <div className={styles.message} role="status" aria-live="polite">
            <span className={styles.spinner} aria-hidden="true" />
            Refreshing product details...
          </div>
        ) : currentLookupState.status === "error" ? (
          <section className={styles.messagePanel} role="alert">
            <h2>We couldn’t refresh your cart.</h2>
            <p>{currentLookupState.message}</p>
            <button
              className={styles.primaryButton}
              type="button"
              onClick={() => {
                setLookupState({ status: "loading", key: productIdsKey });
                setRetryVersion((version) => version + 1);
              }}
            >
              Try again
            </button>
          </section>
        ) : (
          <div className={styles.cartLayout}>
            <section
              className={styles.items}
              aria-label="Items in your cart"
            >
              {items.map((item) => (
                <CartItemRow
                  key={item.productId}
                  item={item}
                  product={currentLookupState.productsById.get(item.productId)}
                />
              ))}
            </section>

            <aside className={styles.summary} aria-labelledby="summary-title">
              <h2 id="summary-title">Cart summary</h2>
              <div className={styles.summaryRow}>
                <span>Items</span>
                <span>{itemCount}</span>
              </div>
              <div className={styles.summaryRow}>
                <span>Cart subtotal</span>
                <span>{formatPrice(calculateSubtotal(items, currentLookupState.productsById))}</span>
              </div>
              <p className={styles.summaryNote}>
                Based on current product prices. Unavailable products are not
                included. Any future order total will be confirmed by the store.
              </p>
              <Link className={styles.checkoutLink} href="/checkout">
                Continue to checkout
              </Link>
              <Link className={styles.secondaryLink} href="/#collection">
                Continue shopping
              </Link>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}

function calculateSubtotal(
  items: ReturnType<typeof useCart>["items"],
  productsById: Map<string, Product>,
): number {
  return items.reduce((subtotal, item) => {
    const product = productsById.get(item.productId);
    return product ? subtotal + product.price * item.quantity : subtotal;
  }, 0);
}
