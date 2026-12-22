import Link from "next/link";
import type { Product } from "@/types/api";
import { formatPrice } from "@/lib/format-price";
import { ProductImage } from "./product-image";
import styles from "./product-card.module.css";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const inStock = product.stock > 0;

  return (
    <article className={styles.card}>
      <Link
        className={styles.imageLink}
        href={`/products/${product._id}`}
        aria-label={`View ${product.name}`}
      >
        <ProductImage
          alt={product.name}
          imageUrl={product.imageUrl}
          variant="card"
        />
      </Link>

      <div className={styles.content}>
        <p className={styles.category}>{product.category}</p>
        <h2 className={styles.name}>
          <Link href={`/products/${product._id}`}>{product.name}</Link>
        </h2>
        <p className={styles.description}>{product.description}</p>
        <div className={styles.footer}>
          <p className={styles.price}>{formatPrice(product.price)}</p>
          <span className={inStock ? styles.inStock : styles.outOfStock}>
            {inStock ? "In stock" : "Out of stock"}
          </span>
        </div>
        <p className={styles.stockCount}>
          {inStock
            ? `${product.stock} ${product.stock === 1 ? "item" : "items"} available`
            : "Currently unavailable"}
        </p>
      </div>
    </article>
  );
}
