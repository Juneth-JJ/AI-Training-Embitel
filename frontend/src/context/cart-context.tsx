"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type ReactNode,
} from "react";

const CART_STORAGE_KEY = "everyday-goods-cart-v1";
const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

export interface CartItem {
  productId: string;
  quantity: number;
}

interface CartState {
  items: CartItem[];
  hydrated: boolean;
  storageAvailable: boolean;
}

type CartAction =
  | {
      type: "hydrate";
      items: CartItem[];
      storageAvailable: boolean;
    }
  | { type: "storage-unavailable" }
  | {
      type: "add";
      productId: string;
      quantity: number;
      stock: number;
    }
  | {
      type: "set-quantity";
      productId: string;
      quantity: number;
      stock: number;
    }
  | { type: "clear" }
  | { type: "remove"; productId: string };

interface CartContextValue extends CartState {
  itemCount: number;
  addToCart: (productId: string, quantity: number, stock: number) => void;
  setItemQuantity: (
    productId: string,
    quantity: number,
    stock: number,
  ) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
}

const initialState: CartState = {
  items: [],
  hydrated: false,
  storageAvailable: true,
};

const CartContext = createContext<CartContextValue | null>(null);

function safeStockLimit(stock: number): number {
  if (!Number.isFinite(stock) || stock < 1) {
    return 0;
  }
  return Math.min(Math.floor(stock), Number.MAX_SAFE_INTEGER);
}

function isValidQuantity(quantity: number): boolean {
  return Number.isSafeInteger(quantity) && quantity > 0;
}

function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case "hydrate":
      return {
        items: action.items,
        hydrated: true,
        storageAvailable: action.storageAvailable,
      };
    case "storage-unavailable":
      return { ...state, storageAvailable: false };
    case "add": {
      const stock = safeStockLimit(action.stock);
      if (!isValidQuantity(action.quantity) || stock === 0) {
        return state;
      }

      const productId = action.productId.toLowerCase();
      const existingItem = state.items.find(
        (item) => item.productId === productId,
      );
      const currentQuantity = existingItem?.quantity ?? 0;
      const quantity = Math.min(
        currentQuantity + action.quantity,
        stock,
        Number.MAX_SAFE_INTEGER,
      );

      if (quantity === currentQuantity) {
        return state;
      }

      return {
        ...state,
        items: existingItem
          ? state.items.map((item) =>
              item.productId === productId ? { ...item, quantity } : item,
            )
          : [...state.items, { productId, quantity }],
      };
    }
    case "set-quantity": {
      const stock = safeStockLimit(action.stock);
      if (!isValidQuantity(action.quantity) || stock === 0) {
        return state;
      }

      const productId = action.productId.toLowerCase();
      const existingItem = state.items.find(
        (item) => item.productId === productId,
      );
      if (!existingItem) {
        return state;
      }

      const quantity = Math.min(action.quantity, stock);
      if (quantity === existingItem.quantity) {
        return state;
      }

      return {
        ...state,
        items: state.items.map((item) =>
          item.productId === productId ? { ...item, quantity } : item,
        ),
      };
    }
    case "remove":
      return {
        ...state,
        items: state.items.filter(
          (item) => item.productId !== action.productId.toLowerCase(),
        ),
      };
    case "clear":
      return state.items.length === 0 ? state : { ...state, items: [] };
  }
}

function normalizeStoredItems(value: unknown): CartItem[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const seenIds = new Set<string>();
  const items: CartItem[] = [];

  for (const valueItem of value) {
    if (typeof valueItem !== "object" || valueItem === null) {
      continue;
    }

    const item = valueItem as Record<string, unknown>;
    if (
      typeof item.productId !== "string" ||
      !OBJECT_ID_PATTERN.test(item.productId) ||
      typeof item.quantity !== "number" ||
      !isValidQuantity(item.quantity)
    ) {
      continue;
    }

    const productId = item.productId.toLowerCase();
    if (seenIds.has(productId)) {
      continue;
    }

    seenIds.add(productId);
    items.push({ productId, quantity: item.quantity });
  }

  return items;
}

function readStoredItems(): {
  items: CartItem[];
  storageAvailable: boolean;
} {
  let storedValue: string | null;
  try {
    storedValue = window.localStorage.getItem(CART_STORAGE_KEY);
  } catch {
    return { items: [], storageAvailable: false };
  }

  if (storedValue === null) {
    return { items: [], storageAvailable: true };
  }

  try {
    return {
      items: normalizeStoredItems(JSON.parse(storedValue) as unknown),
      storageAvailable: true,
    };
  } catch {
    return { items: [], storageAvailable: true };
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(cartReducer, initialState);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) {
        dispatch({ type: "hydrate", ...readStoredItems() });
      }
    });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!state.hydrated || !state.storageAvailable) {
      return;
    }

    let active = true;
    const storedItems = state.items.map(({ productId, quantity }) => ({
      productId,
      quantity,
    }));

    queueMicrotask(() => {
      if (!active) {
        return;
      }
      try {
        window.localStorage.setItem(
          CART_STORAGE_KEY,
          JSON.stringify(storedItems),
        );
      } catch {
        dispatch({ type: "storage-unavailable" });
      }
    });

    return () => {
      active = false;
    };
  }, [state.hydrated, state.items, state.storageAvailable]);

  const addToCart = useCallback(
    (productId: string, quantity: number, stock: number) => {
      dispatch({ type: "add", productId, quantity, stock });
    },
    [],
  );

  const setItemQuantity = useCallback(
    (productId: string, quantity: number, stock: number) => {
      dispatch({ type: "set-quantity", productId, quantity, stock });
    },
    [],
  );

  const removeFromCart = useCallback((productId: string) => {
    dispatch({ type: "remove", productId });
  }, []);

  const clearCart = useCallback(() => {
    dispatch({ type: "clear" });
  }, []);

  const itemCount = useMemo(
    () =>
      state.items.reduce(
        (count, item) =>
          Math.min(count + item.quantity, Number.MAX_SAFE_INTEGER),
        0,
      ),
    [state.items],
  );

  const contextValue = useMemo(
    () => ({
      ...state,
      itemCount,
      addToCart,
      setItemQuantity,
      removeFromCart,
      clearCart,
    }),
    [state, itemCount, addToCart, setItemQuantity, removeFromCart, clearCart],
  );

  return (
    <CartContext.Provider value={contextValue}>{children}</CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider.");
  }
  return context;
}
