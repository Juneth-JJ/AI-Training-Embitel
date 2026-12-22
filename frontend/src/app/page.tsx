import styles from "./page.module.css";

export default function Home() {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.brand}>
          <span className={styles.brandMark} aria-hidden="true">
            E
          </span>
          <span>Everyday Goods</span>
        </div>
        <span className={styles.headerNote}>A storefront in progress</span>
      </header>

      <main className={styles.main}>
        <section className={styles.welcome} aria-labelledby="welcome-title">
          <p className={styles.eyebrow}>E-COMMERCE TRAINING PROJECT</p>
          <h1 id="welcome-title">A little something for every day.</h1>
          <p className={styles.description}>
            Welcome to our store. Product browsing and shopping features are
            coming soon.
          </p>
          <span className={styles.status}>Storefront setup is ready</span>
        </section>
      </main>

      <footer className={styles.footer}>
        <p>Everyday Goods</p>
        <p>Built for learning, one step at a time.</p>
      </footer>
    </div>
  );
}
