"use client";

import Link from "next/link";
import { useCart } from "@/context/cart-context";
import styles from "./site-header.module.css";

export function SiteHeader() {
  const { hydrated, itemCount } = useCart();

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link className={styles.brand} href="/" aria-label="Everyday Goods home">
          <span className={styles.brandMark} aria-hidden="true">
            E
          </span>
          <span>Everyday Goods</span>
        </Link>
        <nav className={styles.navigation} aria-label="Main navigation">
          <Link href="/#collection">
            <span className={styles.fullShopLabel}>Shop collection</span>
            <span className={styles.shortShopLabel}>Shop</span>
          </Link>
        </nav>
        <span className={styles.note}>Considered essentials, made for living</span>
        <Link
          className={styles.cartLink}
          href="/cart"
          aria-label={
            hydrated
              ? `Cart, ${itemCount} ${itemCount === 1 ? "item" : "items"}`
              : "Cart"
          }
        >
          <svg
            className={styles.cartIcon}
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M4 8h16l-1.2 12H5.2L4 8Z"
              stroke="currentColor"
              strokeLinejoin="round"
              strokeWidth="1.6"
            />
            <path
              d="M9 9V6a3 3 0 0 1 6 0v3"
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth="1.6"
            />
          </svg>
          <span className={styles.cartText}>Cart</span>
          <span className={styles.cartCount} aria-hidden="true">
            {itemCount > 99 ? "99+" : itemCount}
          </span>
        </Link>
      </div>
    </header>
  );
}
