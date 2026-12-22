import { Router } from "express";
import { addOrder, readOrder } from "../controllers/order.controller";
import { validateRequest } from "../middleware/validate-request";
import {
  createOrderSchema,
  orderIdParamsSchema,
} from "../validators/order.validator";

export const orderRouter = Router();

orderRouter.post(
  "/",
  validateRequest(createOrderSchema, "body"),
  addOrder,
);
orderRouter.get(
  "/:id",
  validateRequest(orderIdParamsSchema, "params"),
  readOrder,
);
