"use client";

import Link from "next/link";
import { formatPrice } from "@/lib/format-price";
import type { Product } from "@/types/api";
import { useCart, type CartItem } from "@/context/cart-context";
import { ProductImage } from "./product-image";
import styles from "./cart-item-row.module.css";

interface CartItemRowProps {
  item: CartItem;
  product?: Product;
}

export function CartItemRow({ item, product }: CartItemRowProps) {
  const { removeFromCart, setItemQuantity } = useCart();
  const name = product?.name ?? "Product unavailable";
  const inStock = product !== undefined && product.stock > 0;
  const exceedsStock = product !== undefined && item.quantity > product.stock;

  return (
    <article className={styles.item}>
      <div className={styles.image}>
        <ProductImage
          alt={name}
          imageUrl={product?.imageUrl}
          variant="card"
        />
      </div>

      <div className={styles.details}>
        {product ? (
          <>
            <p className={styles.category}>{product.category}</p>
            <h2 className={styles.name}>
              <Link href={`/products/${encodeURIComponent(product._id)}`}>
                {product.name}
              </Link>
            </h2>
            <p className={styles.unitPrice}>
              {formatPrice(product.price)} <span>each</span>
            </p>
            <p
              className={
                !inStock || exceedsStock
                  ? styles.stockWarning
                  : styles.stockAvailable
              }
              role={!inStock || exceedsStock ? "status" : undefined}
            >
              {!inStock
                ? "Out of stock"
                : exceedsStock
                  ? `Only ${product.stock} available. Reduce the quantity.`
                  : `${product.stock} available`}
            </p>
            <div className={styles.itemFooter}>
              <div
                className={styles.quantityControls}
                aria-label={`Quantity for ${product.name}`}
              >
                <button
                  type="button"
                  aria-label={`Decrease quantity of ${product.name}`}
                  disabled={!inStock || item.quantity <= 1}
                  onClick={() =>
                    setItemQuantity(
                      item.productId,
                      item.quantity - 1,
                      product.stock,
                    )
                  }
                >
                  −
                </button>
                <span aria-live="polite">{item.quantity}</span>
                <button
                  type="button"
                  aria-label={`Increase quantity of ${product.name}`}
                  disabled={!inStock || item.quantity >= product.stock}
                  onClick={() =>
                    setItemQuantity(
                      item.productId,
                      item.quantity + 1,
                      product.stock,
                    )
                  }
                >
                  +
                </button>
              </div>
              <p className={styles.subtotal}>
                {formatPrice(product.price * item.quantity)}
              </p>
            </div>
          </>
        ) : (
          <div className={styles.unavailable}>
            <p className={styles.category}>UNAVAILABLE</p>
            <h2 className={styles.name}>This product is no longer available</h2>
            <p className={styles.stockWarning}>
              It has been removed from the store. Remove it from your cart to
              continue.
            </p>
          </div>
        )}

        <button
          className={styles.removeButton}
          type="button"
          onClick={() => removeFromCart(item.productId)}
          aria-label={`Remove ${name} from cart`}
        >
          Remove
        </button>
      </div>
    </article>
  );
}
