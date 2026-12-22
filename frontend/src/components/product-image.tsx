"use client";

import Image from "next/image";
import { useState } from "react";
import styles from "./product-image.module.css";

interface ProductImageProps {
  alt: string;
  imageUrl?: string;
  variant: "card" | "detail";
}

export function ProductImage({
  alt,
  imageUrl,
  variant,
}: ProductImageProps) {
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);
  const frameClass =
    variant === "detail" ? styles.detailFrame : styles.cardFrame;

  return (
    <div className={frameClass}>
      {imageUrl && failedImageUrl !== imageUrl ? (
        <Image
          className={styles.image}
          src={imageUrl}
          alt={alt}
          fill
          sizes={
            variant === "detail"
              ? "(max-width: 800px) 100vw, 50vw"
              : "(max-width: 640px) 100vw, (max-width: 960px) 50vw, 33vw"
          }
          unoptimized
          onError={() => setFailedImageUrl(imageUrl)}
        />
      ) : (
        <div className={styles.placeholder} aria-hidden="true">
          <svg viewBox="0 0 80 80" fill="none">
            <path
              d="M40 62V33m0 12c-11 0-18-6-18-15 10 0 17 5 18 15Zm0-8c0-10 6-17 17-17 0 10-6 17-17 17Z"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2.5"
            />
            <path
              d="M26 63h28"
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth="2.5"
            />
          </svg>
          <span>Everyday Goods</span>
        </div>
      )}
    </div>
  );
}
