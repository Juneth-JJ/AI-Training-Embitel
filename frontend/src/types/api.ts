export interface Product {
  _id: string;
  name: string;
  description: string;
  price: number;
  imageUrl?: string;
  category: string;
  stock: number;
  createdAt: string;
  updatedAt: string;
  __v: number;
}

export interface DeliveryAddress {
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface OrderItem {
  productId: string;
  productName: string;
  unitPrice: number;
  quantity: number;
}

export type OrderStatus =
  | "pending"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export interface Order {
  _id: string;
  customerName: string;
  customerEmail: string;
  customerPhoneNumber: string;
  deliveryAddress: DeliveryAddress;
  items: OrderItem[];
  totalAmount: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  __v: number;
}

export interface CreateOrderRequest {
  customerName: string;
  customerEmail: string;
  customerPhoneNumber: string;
  deliveryAddress: DeliveryAddress;
  items: Array<Pick<OrderItem, "productId" | "quantity">>;
}

export interface ApiSuccess<T> {
  data: T;
}

export interface ApiErrorResponse {
  error: {
    message: string;
  };
}
