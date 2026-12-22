"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useCart } from "@/context/cart-context";
import { ApiClientError, createOrder, getProducts } from "@/lib/api";
import { formatPrice } from "@/lib/format-price";
import type {
  CreateOrderRequest,
  Product,
} from "@/types/api";
import { SiteHeader } from "./site-header";
import styles from "./checkout-page.module.css";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface CheckoutFields {
  customerName: string;
  customerEmail: string;
  customerPhoneNumber: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

type CheckoutField = keyof CheckoutFields;
type FieldErrors = Partial<Record<CheckoutField, string>>;

type ProductLookupState =
  | { status: "loading"; key: string }
  | { status: "success"; key: string; productsById: Map<string, Product> }
  | { status: "error"; key: string; message: string };

type SubmissionFailure = {
  message: string;
  outcomeUnknown: boolean;
};

const initialFields: CheckoutFields = {
  customerName: "",
  customerEmail: "",
  customerPhoneNumber: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  state: "",
  postalCode: "",
  country: "",
};

function validateFields(fields: CheckoutFields): FieldErrors {
  const errors: FieldErrors = {};

  if (!fields.customerName.trim()) {
    errors.customerName = "Enter your full name.";
  }
  if (!fields.customerEmail.trim()) {
    errors.customerEmail = "Enter your email address.";
  } else if (!EMAIL_PATTERN.test(fields.customerEmail.trim())) {
    errors.customerEmail = "Enter a valid email address.";
  }
  if (!fields.customerPhoneNumber.trim()) {
    errors.customerPhoneNumber = "Enter your phone number.";
  }
  if (!fields.addressLine1.trim()) {
    errors.addressLine1 = "Enter your address line 1.";
  }
  if (!fields.city.trim()) {
    errors.city = "Enter your city.";
  }
  if (!fields.state.trim()) {
    errors.state = "Enter your state.";
  }
  if (!fields.postalCode.trim()) {
    errors.postalCode = "Enter your postal code.";
  }
  if (!fields.country.trim()) {
    errors.country = "Enter your country.";
  }

  return errors;
}

function getSubmissionFailure(error: unknown): SubmissionFailure {
  if (error instanceof ApiClientError) {
    if (error.status === 409) {
      return {
        message:
          "Stock changed while you were checking out. Your cart is preserved; review availability before trying again.",
        outcomeUnknown: false,
      };
    }
    if (error.status === 404) {
      return {
        message:
          "A product in your cart is no longer available. Your cart is preserved; return to the cart to remove it.",
        outcomeUnknown: false,
      };
    }
    if (error.status === 400) {
      return {
        message:
          "The store could not accept these details. Review the form and your cart; your cart is preserved.",
        outcomeUnknown: false,
      };
    }
    if (error.status === undefined || error.status >= 500) {
      return {
        message:
          "We could not confirm whether your order was created. Your cart is preserved. Do not submit again until you can confirm the request status, to avoid a duplicate order.",
        outcomeUnknown: true,
      };
    }
    return {
      message: `${error.message} Your cart is preserved.`,
      outcomeUnknown: false,
    };
  }

  return {
    message:
      "We could not confirm whether your order was created. Your cart is preserved. Do not submit again until you can confirm the request status, to avoid a duplicate order.",
    outcomeUnknown: true,
  };
}

export function CheckoutPage() {
  const router = useRouter();
  const {
    hydrated,
    items,
    storageAvailable,
    clearCart,
  } = useCart();
  const [fields, setFields] = useState(initialFields);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [productRetryVersion, setProductRetryVersion] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [submissionOutcomeUnknown, setSubmissionOutcomeUnknown] =
    useState(false);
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
  }, [hydrated, productIdsKey, productRetryVersion]);

  const currentLookupState =
    lookupState.key === productIdsKey
      ? lookupState
      : { status: "loading" as const, key: productIdsKey };

  function updateField(field: CheckoutField, value: string) {
    setFields((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => {
      if (!current[field]) {
        return current;
      }
      const next = { ...current };
      delete next[field];
      return next;
    });
    if (!submissionOutcomeUnknown) {
      setSubmissionError(null);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      isSubmitting ||
      submissionOutcomeUnknown ||
      !hydrated ||
      items.length === 0
    ) {
      return;
    }

    const errors = validateFields(fields);
    setFieldErrors(errors);
    setSubmissionError(null);
    if (Object.keys(errors).length > 0) {
      return;
    }

    if (currentLookupState.status !== "success") {
      return;
    }

    const missingProduct = items.some(
      (item) => !currentLookupState.productsById.has(item.productId),
    );
    const insufficientStock = items.some((item) => {
      const product = currentLookupState.productsById.get(item.productId);
      return product !== undefined && item.quantity > product.stock;
    });
    if (missingProduct || insufficientStock) {
      return;
    }

    const payload: CreateOrderRequest = {
      customerName: fields.customerName.trim(),
      customerEmail: fields.customerEmail.trim(),
      customerPhoneNumber: fields.customerPhoneNumber.trim(),
      deliveryAddress: {
        addressLine1: fields.addressLine1.trim(),
        addressLine2: fields.addressLine2.trim(),
        city: fields.city.trim(),
        state: fields.state.trim(),
        postalCode: fields.postalCode.trim(),
        country: fields.country.trim(),
      },
      items: items.map(({ productId, quantity }) => ({ productId, quantity })),
    };

    setIsSubmitting(true);
    try {
      const order = await createOrder(payload);
      if (!/^[0-9a-fA-F]{24}$/.test(order._id)) {
        throw new ApiClientError("The store returned an invalid order ID.");
      }
      clearCart();
      router.replace(`/orders/${encodeURIComponent(order._id)}`);
    } catch (error: unknown) {
      const failure = getSubmissionFailure(error);
      setSubmissionError(failure.message);
      setSubmissionOutcomeUnknown(failure.outcomeUnknown);
      setIsSubmitting(false);
    }
  }

  return (
    <div className={styles.page}>
      <SiteHeader />
      <main id="main-content" className={styles.main} tabIndex={-1}>
        <Link className={styles.backLink} href="/cart">
          <span aria-hidden="true">←</span> Back to cart
        </Link>
        <header className={styles.heading}>
          <p className={styles.eyebrow}>ALMOST THERE</p>
          <h1>Checkout</h1>
          <p>Your order total and stock will be confirmed by the store.</p>
        </header>

        {hydrated && !storageAvailable && (
          <p className={styles.storageNotice} role="status">
            Browser storage is unavailable. Your cart may not be saved for next
            time.
          </p>
        )}

        {!hydrated ? (
          <div className={styles.message} role="status" aria-live="polite">
            <span className={styles.spinner} aria-hidden="true" />
            Loading your cart...
          </div>
        ) : items.length === 0 ? (
          <section className={styles.messagePanel}>
            <h2>Your cart is empty.</h2>
            <p>Add something from the collection before checking out.</p>
            <Link className={styles.primaryLink} href="/#collection">
              Browse the collection
            </Link>
          </section>
        ) : currentLookupState.status === "loading" ? (
          <div className={styles.message} role="status" aria-live="polite">
            <span className={styles.spinner} aria-hidden="true" />
            Refreshing your cart details...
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
                setProductRetryVersion((version) => version + 1);
              }}
            >
              Try again
            </button>
          </section>
        ) : (
          <CheckoutForm
            fields={fields}
            fieldErrors={fieldErrors}
            productsById={currentLookupState.productsById}
            items={items}
            submissionError={submissionError}
            submissionOutcomeUnknown={submissionOutcomeUnknown}
            isSubmitting={isSubmitting}
            onFieldChange={updateField}
            onSubmit={handleSubmit}
          />
        )}
      </main>
    </div>
  );
}

interface CheckoutFormProps {
  fields: CheckoutFields;
  fieldErrors: FieldErrors;
  productsById: Map<string, Product>;
  items: ReturnType<typeof useCart>["items"];
  submissionError: string | null;
  submissionOutcomeUnknown: boolean;
  isSubmitting: boolean;
  onFieldChange: (field: CheckoutField, value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

function CheckoutForm({
  fields,
  fieldErrors,
  productsById,
  items,
  submissionError,
  submissionOutcomeUnknown,
  isSubmitting,
  onFieldChange,
  onSubmit,
}: CheckoutFormProps) {
  const hasMissingProduct = items.some(
    (item) => !productsById.has(item.productId),
  );
  const hasInsufficientStock = items.some((item) => {
    const product = productsById.get(item.productId);
    return product !== undefined && item.quantity > product.stock;
  });
  const estimatedSubtotal = items.reduce((subtotal, item) => {
    const product = productsById.get(item.productId);
    return product ? subtotal + product.price * item.quantity : subtotal;
  }, 0);
  const cannotSubmit =
    hasMissingProduct || hasInsufficientStock || isSubmitting;

  return (
    <form className={styles.checkoutLayout} noValidate onSubmit={onSubmit}>
      <div className={styles.formSections}>
        <section className={styles.formPanel} aria-labelledby="contact-title">
          <h2 id="contact-title">Contact information</h2>
          <div className={styles.fieldGrid}>
            <FormField
              id="customer-name"
              label="Full name"
              value={fields.customerName}
              error={fieldErrors.customerName}
              autoComplete="name"
              onChange={(value) => onFieldChange("customerName", value)}
            />
            <FormField
              id="customer-email"
              label="Email address"
              type="email"
              value={fields.customerEmail}
              error={fieldErrors.customerEmail}
              autoComplete="email"
              onChange={(value) => onFieldChange("customerEmail", value)}
            />
            <FormField
              id="customer-phone"
              label="Phone number"
              type="tel"
              value={fields.customerPhoneNumber}
              error={fieldErrors.customerPhoneNumber}
              autoComplete="tel"
              onChange={(value) =>
                onFieldChange("customerPhoneNumber", value)
              }
            />
          </div>
        </section>

        <section className={styles.formPanel} aria-labelledby="address-title">
          <h2 id="address-title">Delivery address</h2>
          <div className={styles.fieldGrid}>
            <FormField
              id="address-line-1"
              label="Address line 1"
              value={fields.addressLine1}
              error={fieldErrors.addressLine1}
              autoComplete="address-line1"
              wide
              onChange={(value) => onFieldChange("addressLine1", value)}
            />
            <FormField
              id="address-line-2"
              label="Address line 2 (optional)"
              value={fields.addressLine2}
              autoComplete="address-line2"
              required={false}
              wide
              onChange={(value) => onFieldChange("addressLine2", value)}
            />
            <FormField
              id="city"
              label="City"
              value={fields.city}
              error={fieldErrors.city}
              autoComplete="address-level2"
              onChange={(value) => onFieldChange("city", value)}
            />
            <FormField
              id="state"
              label="State"
              value={fields.state}
              error={fieldErrors.state}
              autoComplete="address-level1"
              onChange={(value) => onFieldChange("state", value)}
            />
            <FormField
              id="postal-code"
              label="Postal code"
              value={fields.postalCode}
              error={fieldErrors.postalCode}
              autoComplete="postal-code"
              onChange={(value) => onFieldChange("postalCode", value)}
            />
            <FormField
              id="country"
              label="Country"
              value={fields.country}
              error={fieldErrors.country}
              autoComplete="country-name"
              onChange={(value) => onFieldChange("country", value)}
            />
          </div>
        </section>
      </div>

      <aside className={styles.summary} aria-labelledby="checkout-summary-title">
        <h2 id="checkout-summary-title">Your items</h2>
        <div className={styles.summaryItems}>
          {items.map((item) => {
            const product = productsById.get(item.productId);
            return (
              <div className={styles.summaryItem} key={item.productId}>
                <div className={styles.summaryItemInfo}>
                  <p>{product?.name ?? "Product unavailable"}</p>
                  {product ? (
                    <span>
                      Qty {item.quantity} · {formatPrice(product.price)} each
                    </span>
                  ) : (
                    <span>Remove this unavailable item from your cart.</span>
                  )}
                </div>
                {product && (
                  <span className={styles.summaryItemPrice}>
                    {formatPrice(product.price * item.quantity)}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {hasMissingProduct && (
          <p className={styles.stockIssue} role="alert">
            A product is no longer available.{" "}
            <Link href="/cart">Return to your cart to remove it.</Link>
          </p>
        )}
        {hasInsufficientStock && (
          <p className={styles.stockIssue} role="alert">
            One or more quantities exceed current stock.{" "}
            <Link href="/cart">Return to your cart to adjust them.</Link>
          </p>
        )}

        <div className={styles.estimatedTotal}>
          <span>Estimated subtotal</span>
          <strong>{formatPrice(estimatedSubtotal)}</strong>
        </div>
        <p className={styles.summaryNote}>
          This is an estimate using current product prices. The store calculates
          and confirms the final order total.
        </p>

        {submissionError && (
          <div className={styles.submissionError} role="alert">
            <p>{submissionError}</p>
            {!submissionOutcomeUnknown && (
              <Link href="/cart">Review your cart</Link>
            )}
          </div>
        )}

        <button
          className={styles.submitButton}
          type="submit"
          disabled={cannotSubmit || submissionOutcomeUnknown}
        >
          {isSubmitting ? "Placing your order..." : "Place order"}
        </button>
      </aside>
    </form>
  );
}

interface FormFieldProps {
  id: string;
  label: string;
  value: string;
  error?: string;
  type?: "text" | "email" | "tel";
  autoComplete?: string;
  required?: boolean;
  wide?: boolean;
  onChange: (value: string) => void;
}

function FormField({
  id,
  label,
  value,
  error,
  type = "text",
  autoComplete,
  required = true,
  wide = false,
  onChange,
}: FormFieldProps) {
  return (
    <div className={`${styles.field} ${wide ? styles.fieldWide : ""}`}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type={type}
        value={value}
        required={required}
        autoComplete={autoComplete}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(event) => onChange(event.currentTarget.value)}
      />
      {error && (
        <p className={styles.fieldError} id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}
