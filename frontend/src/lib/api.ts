import type {
  ApiErrorResponse,
  ApiSuccess,
  CreateOrderRequest,
  Order,
  Product,
} from "@/types/api";

export class ApiClientError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = "ApiClientError";
  }
}

function isApiErrorResponse(value: unknown): value is ApiErrorResponse {
  if (typeof value !== "object" || value === null || !("error" in value)) {
    return false;
  }

  const error = value.error;
  return (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  );
}

async function requestData<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  let response: Response;
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  try {
    response = await fetch(path, {
      ...init,
      headers,
      cache: init.cache ?? "no-store",
    });
  } catch (error: unknown) {
    if (
      init.signal?.aborted ||
      (error instanceof Error && error.name === "AbortError")
    ) {
      throw error;
    }
    throw new ApiClientError(
      "Unable to reach the store. Check your connection and try again.",
    );
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new ApiClientError(
      response.ok
        ? "The store returned an unreadable response. Please try again."
        : "The store is temporarily unavailable. Please try again.",
      response.status,
    );
  }

  if (!response.ok) {
    const message = isApiErrorResponse(body)
      ? body.error.message
      : `The store request failed (${response.status}). Please try again.`;
    throw new ApiClientError(message, response.status);
  }

  if (typeof body !== "object" || body === null || !("data" in body)) {
    throw new ApiClientError("The store returned an unexpected response.");
  }

  return (body as ApiSuccess<T>).data;
}

export function getProducts(signal?: AbortSignal): Promise<Product[]> {
  return requestData<Product[]>("/api/v1/products", { signal });
}

export function getProduct(
  id: string,
  signal?: AbortSignal,
): Promise<Product> {
  return requestData<Product>(
    `/api/v1/products/${encodeURIComponent(id)}`,
    { signal },
  );
}

export function createOrder(input: CreateOrderRequest): Promise<Order> {
  return requestData<Order>("/api/v1/orders", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function getOrder(id: string, signal?: AbortSignal): Promise<Order> {
  return requestData<Order>(
    `/api/v1/orders/${encodeURIComponent(id)}`,
    { signal },
  );
}
