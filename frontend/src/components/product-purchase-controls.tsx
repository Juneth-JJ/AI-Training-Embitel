"use client";

import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/context/cart-context";
import type { Product } from "@/types/api";
import styles from "./product-purchase-controls.module.css";

export function ProductPurchaseControls({ product }: { product: Product }) {
  const { items, addToCart } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [announcement, setAnnouncement] = useState("");
  const quantityInCart =
    items.find((item) => item.productId === product._id.toLowerCase())
      ?.quantity ?? 0;
  const availableToAdd = Math.max(0, product.stock - quantityInCart);
  const selectedQuantity = Math.min(quantity, Math.max(availableToAdd, 1));

  function handleQuantityChange(value: number) {
    if (
      Number.isSafeInteger(value) &&
      value > 0 &&
      value <= availableToAdd
    ) {
      setQuantity(value);
      setAnnouncement("");
    }
  }

  function handleAddToCart() {
    if (availableToAdd < 1) {
      return;
    }
    addToCart(product._id, selectedQuantity, product.stock);
    setAnnouncement(
      `${selectedQuantity} ${
        selectedQuantity === 1 ? "item" : "items"
      } added to your cart.`,
    );
  }

  return (
    <div className={styles.controls}>
      {product.stock > 0 ? (
        <>
          <label className={styles.quantityLabel} htmlFor="product-quantity">
            Quantity
          </label>
          <div className={styles.actionRow}>
            <input
              id="product-quantity"
              className={styles.quantityInput}
              type="number"
              inputMode="numeric"
              min={1}
              max={Math.max(availableToAdd, 1)}
              step={1}
              value={selectedQuantity}
              disabled={availableToAdd === 0}
              onChange={(event) =>
                handleQuantityChange(event.currentTarget.valueAsNumber)
              }
            />
            <button
              className={styles.addButton}
              type="button"
              disabled={availableToAdd === 0}
              onClick={handleAddToCart}
            >
              {availableToAdd === 0 ? "All available stock is in your cart" : "Add to cart"}
            </button>
          </div>
          {quantityInCart > 0 && (
            <p className={styles.inCart}>
              {quantityInCart} {quantityInCart === 1 ? "item" : "items"} already
              in your cart
              {" · "}
              <Link href="/cart">View cart</Link>
            </p>
          )}
        </>
      ) : (
        <p className={styles.unavailable}>This item is currently out of stock.</p>
      )}
      <p className={styles.announcement} aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}
