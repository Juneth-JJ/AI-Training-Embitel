"use client";

import { useEffect, useState } from "react";
import { getProducts } from "@/lib/api";
import { ProductGrid, ProductGridSkeleton } from "@/components/product-grid";
import { SiteHeader } from "@/components/site-header";
import styles from "./page.module.css";

type ProductListState =
  | { status: "loading" }
  | { status: "success"; products: Awaited<ReturnType<typeof getProducts>> }
  | { status: "error"; message: string };

export default function Home() {
  const [requestVersion, setRequestVersion] = useState(0);
  const [productList, setProductList] = useState<ProductListState>({
    status: "loading",
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    getProducts(controller.signal)
      .then((products) => setProductList({ status: "success", products }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) {
          return;
        }
        const message =
          error instanceof Error
            ? error.message
            : "We couldn’t load products right now. Please try again.";
        setProductList({ status: "error", message });
      });

    return () => controller.abort();
  }, [requestVersion]);

  function retryLoadingProducts() {
    setProductList({ status: "loading" });
    setRequestVersion((version) => version + 1);
  }

  const normalizedSearchQuery = searchQuery.trim().toLowerCase();
  const categories =
    productList.status === "success"
      ? Array.from(
          new Set(productList.products.map((product) => product.category)),
        ).sort((first, second) => first.localeCompare(second))
      : [];
  const filteredProducts =
    productList.status === "success"
      ? productList.products.filter((product) => {
          const matchesSearch =
            product.name.toLowerCase().includes(normalizedSearchQuery) ||
            product.description.toLowerCase().includes(normalizedSearchQuery);
          const matchesCategory =
            selectedCategory === "" || product.category === selectedCategory;

          return matchesSearch && matchesCategory;
        })
      : [];
  const hasActiveFilters =
    normalizedSearchQuery.length > 0 || selectedCategory !== "";

  function clearFilters() {
    setSearchQuery("");
    setSelectedCategory("");
  }

  return (
    <div className={styles.page}>
      <SiteHeader />
      <main id="main-content" tabIndex={-1}>
        <section className={styles.hero}>
          <div className={styles.heroInner}>
            <p className={styles.eyebrow}>A MORE THOUGHTFUL EVERYDAY</p>
            <h1>Good things, chosen with care.</h1>
            <p className={styles.heroCopy}>
              Discover useful, well-made finds for the moments that make a
              house feel like home.
            </p>
          </div>
          <span className={styles.heroAccent} aria-hidden="true">
            <svg viewBox="0 0 120 120" fill="none">
              <path
                d="M60 98V47m0 20c-18 0-29-10-29-26 17 0 28 9 29 26Zm0-14c0-17 10-28 27-28 0 17-10 28-27 28Z"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
              />
              <path
                d="M35 99h50"
                stroke="currentColor"
                strokeLinecap="round"
                strokeWidth="2"
              />
            </svg>
          </span>
        </section>

        <section
          id="collection"
          className={styles.collection}
          aria-labelledby="collection-title"
        >
          <div className={styles.sectionHeading}>
            <div>
              <p className={styles.sectionEyebrow}>THE COLLECTION</p>
              <h2 id="collection-title">Find your everyday favourite</h2>
            </div>
            {productList.status === "success" && (
              <p className={styles.productCount}>
                {hasActiveFilters ? (
                  <>
                    {filteredProducts.length} of {productList.products.length}{" "}
                    {productList.products.length === 1 ? "piece" : "pieces"}
                  </>
                ) : (
                  <>
                    {productList.products.length}{" "}
                    {productList.products.length === 1 ? "piece" : "pieces"}
                  </>
                )}
              </p>
            )}
          </div>

          {productList.status === "loading" && (
            <div aria-live="polite" aria-busy="true">
              <span className={styles.srOnly}>Loading products</span>
              <ProductGridSkeleton />
            </div>
          )}

          {productList.status === "error" && (
            <div className={styles.messagePanel} role="alert">
              <span className={styles.messageIcon} aria-hidden="true">
                !
              </span>
              <h3>We couldn’t load the collection</h3>
              <p>{productList.message}</p>
              <button
                className={styles.retryButton}
                onClick={retryLoadingProducts}
                type="button"
              >
                Try again
              </button>
            </div>
          )}

          {productList.status === "success" &&
            (productList.products.length > 0 ? (
              <>
                <div className={styles.filters}>
                  <div className={styles.filterField}>
                    <label
                      className={styles.filterLabel}
                      htmlFor="product-search"
                    >
                      Search products
                    </label>
                    <input
                      className={styles.searchInput}
                      id="product-search"
                      onChange={(event) => setSearchQuery(event.target.value)}
                      placeholder="Search by name or description"
                      type="search"
                      value={searchQuery}
                    />
                  </div>
                  <div className={styles.filterField}>
                    <label
                      className={styles.filterLabel}
                      htmlFor="product-category"
                    >
                      Category
                    </label>
                    <select
                      className={styles.categorySelect}
                      id="product-category"
                      onChange={(event) =>
                        setSelectedCategory(event.target.value)
                      }
                      value={selectedCategory}
                    >
                      <option value="">All categories</option>
                      {categories.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </div>
                  {hasActiveFilters && filteredProducts.length > 0 && (
                    <button
                      className={styles.clearFiltersButton}
                      onClick={clearFilters}
                      type="button"
                    >
                      Clear filters
                    </button>
                  )}
                </div>
                {filteredProducts.length > 0 ? (
                  <ProductGrid products={filteredProducts} />
                ) : (
                  <div className={styles.messagePanel} role="status">
                    <h3>No matching products</h3>
                    <p>
                      Try another search or category, or clear your filters to
                      see the full collection.
                    </p>
                    <button
                      className={styles.clearFiltersButton}
                      onClick={clearFilters}
                      type="button"
                    >
                      Clear filters
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className={styles.messagePanel}>
                <span className={styles.emptyIcon} aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none">
                    <path
                      d="M12 3v18M3 12h18m-15.36-6.36 12.72 12.72m0-12.72L5.64 18.36"
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeWidth="1.5"
                    />
                  </svg>
                </span>
                <h3>A little room for something lovely</h3>
                <p>
                  There are no products to show just yet. Please check back
                  soon.
                </p>
              </div>
            ))}
        </section>
      </main>

    </div>
  );
}
