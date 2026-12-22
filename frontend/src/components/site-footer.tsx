import Link from "next/link";
import styles from "./site-footer.module.css";

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <Link className={styles.brand} href="/">
          Everyday Goods
        </Link>
        <nav className={styles.navigation} aria-label="Footer navigation">
          <Link href="/#collection">Shop collection</Link>
          <Link href="/cart">Your cart</Link>
        </nav>
        <p className={styles.tagline}>
          Thoughtful finds for everyday living.
        </p>
      </div>
    </footer>
  );
}
