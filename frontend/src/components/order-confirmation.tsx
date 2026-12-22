"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ApiClientError, getOrder } from "@/lib/api";
import { formatPrice } from "@/lib/format-price";
import type { Order } from "@/types/api";
import { SiteHeader } from "./site-header";
import styles from "./order-confirmation.module.css";

const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

type OrderState =
  | { status: "loading"; orderId: string }
  | { status: "success"; orderId: string; order: Order }
  | { status: "not-found"; orderId: string }
  | { status: "error"; orderId: string; message: string };

interface OrderConfirmationProps {
  orderId: string;
}

export function OrderConfirmation({ orderId }: OrderConfirmationProps) {
  const [retryVersion, setRetryVersion] = useState(0);
  const [orderState, setOrderState] = useState<OrderState>({
    status: "loading",
    orderId,
  });
  const validOrderId = OBJECT_ID_PATTERN.test(orderId);

  useEffect(() => {
    if (!validOrderId) {
      return;
    }

    const controller = new AbortController();
    getOrder(orderId, controller.signal)
      .then((order) => {
        if (!controller.signal.aborted) {
          setOrderState({ status: "success", orderId, order });
        }
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) {
          return;
        }
        if (error instanceof ApiClientError && error.status === 404) {
          setOrderState({ status: "not-found", orderId });
          return;
        }
        setOrderState({
          status: "error",
          orderId,
          message:
            error instanceof Error
              ? error.message
              : "The order could not be loaded. Please try again.",
        });
      });

    return () => controller.abort();
  }, [orderId, retryVersion, validOrderId]);

  const currentState =
    orderState.orderId === orderId
      ? orderState
      : { status: "loading" as const, orderId };

  return (
    <div className={styles.page}>
      <SiteHeader />
      <main id="main-content" className={styles.main} tabIndex={-1}>
        {!validOrderId ? (
          <MessagePanel
            title="This order link is invalid."
            message="Check the link and make sure it contains a valid order ID."
            actionLabel="Return to the collection"
            actionHref="/#collection"
          />
        ) : currentState.status === "loading" ? (
          <div className={styles.loading} role="status" aria-live="polite">
            <span className={styles.spinner} aria-hidden="true" />
            Loading your order...
          </div>
        ) : currentState.status === "not-found" ? (
          <MessagePanel
            title="We couldn’t find that order."
            message="The order may not exist, or the confirmation link may be incorrect."
            actionLabel="Return to the collection"
            actionHref="/#collection"
          />
        ) : currentState.status === "error" ? (
          <section className={styles.messagePanel} role="alert">
            <h1>We couldn’t load your order.</h1>
            <p>{currentState.message}</p>
            <button
              className={styles.primaryButton}
              type="button"
              onClick={() => {
                setOrderState({ status: "loading", orderId });
                setRetryVersion((version) => version + 1);
              }}
            >
              Try again
            </button>
          </section>
        ) : (
          <OrderDetails order={currentState.order} />
        )}
      </main>
    </div>
  );
}

function OrderDetails({ order }: { order: Order }) {
  const address = order.deliveryAddress;
  const [copyStatus, setCopyStatus] = useState("");

  async function copyOrderId() {
    try {
      await navigator.clipboard.writeText(order._id);
      setCopyStatus("Order ID copied.");
    } catch {
      setCopyStatus("Unable to copy. Select the ID above to copy it manually.");
    }
  }

  return (
    <article className={styles.orderCard}>
      <header className={styles.confirmationHeader}>
        <span className={styles.confirmationMark} aria-hidden="true">
          ✓
        </span>
        <p className={styles.eyebrow}>ORDER RECEIVED</p>
        <h1>Thank you for your order, {order.customerName}.</h1>
        <p>
          We’ve received your order and will use the details below for delivery.
        </p>
      </header>

      <div className={styles.orderMeta}>
        <div>
          <span>Order ID</span>
          <div className={styles.orderIdValue}>
            <code>{order._id}</code>
            <button
              type="button"
              aria-label="Copy order ID"
              onClick={copyOrderId}
            >
              Copy ID
            </button>
          </div>
          <p className={styles.copyStatus} role="status" aria-live="polite">
            {copyStatus}
          </p>
        </div>
        <div>
          <span>Status</span>
          <strong className={styles.status}>{order.status}</strong>
        </div>
      </div>

      <div className={styles.detailsGrid}>
        <section className={styles.detailSection}>
          <h2>Customer</h2>
          <p>{order.customerName}</p>
          <p>
            <a href={`mailto:${order.customerEmail}`}>{order.customerEmail}</a>
          </p>
          <p>{order.customerPhoneNumber}</p>
        </section>

        <section className={styles.detailSection}>
          <h2>Delivery address</h2>
          <p>{address.addressLine1}</p>
          {address.addressLine2 && <p>{address.addressLine2}</p>}
          <p>
            {address.city}, {address.state} {address.postalCode}
          </p>
          <p>{address.country}</p>
        </section>
      </div>

      <section className={styles.itemsSection}>
        <h2>Items in your order</h2>
        <div className={styles.itemsList}>
          {order.items.map((item, index) => (
            <div
              className={styles.orderItem}
              key={`${item.productId}-${index}`}
            >
              <div>
                <p className={styles.productName}>{item.productName}</p>
                <p className={styles.itemMeta}>
                  Quantity: {item.quantity} · Unit price:{" "}
                  {formatPrice(item.unitPrice)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className={styles.totalRow}>
        <span>Order total</span>
        <strong>{formatPrice(order.totalAmount)}</strong>
      </div>

      <Link className={styles.continueLink} href="/#collection">
        Continue shopping
      </Link>
    </article>
  );
}

interface MessagePanelProps {
  title: string;
  message: string;
  actionLabel: string;
  actionHref: string;
}

function MessagePanel({
  title,
  message,
  actionLabel,
  actionHref,
}: MessagePanelProps) {
  return (
    <section className={styles.messagePanel}>
      <h1>{title}</h1>
      <p>{message}</p>
      <Link className={styles.primaryLink} href={actionHref}>
        {actionLabel}
      </Link>
    </section>
  );
}
