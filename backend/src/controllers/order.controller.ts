import type { RequestHandler } from "express";
import { ApiError } from "../middleware/api-error";
import { createOrder, getOrderById } from "../services/order.service";
import type { CreateOrderInput } from "../validators/order.validator";

type OrderIdParams = { id: string };

export const addOrder: RequestHandler<
  Record<string, never>,
  unknown,
  CreateOrderInput
> = async (request, response) => {
  const order = await createOrder(request.body);
  response.status(201).json({ data: order });
};

export const readOrder: RequestHandler<OrderIdParams> = async (
  request,
  response,
) => {
  const order = await getOrderById(request.params.id);
  if (!order) {
    throw new ApiError(404, "Order not found.");
  }
  response.status(200).json({ data: order });
};
