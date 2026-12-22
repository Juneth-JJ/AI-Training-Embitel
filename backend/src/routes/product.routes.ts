import { Router } from "express";
import {
  addProduct,
  editProduct,
  listProducts,
  readProduct,
  removeProduct,
} from "../controllers/product.controller";
import { validateRequest } from "../middleware/validate-request";
import {
  createProductSchema,
  productIdParamsSchema,
  updateProductSchema,
} from "../validators/product.validator";

export const productRouter = Router();

productRouter.get("/", listProducts);
productRouter.get(
  "/:id",
  validateRequest(productIdParamsSchema, "params"),
  readProduct,
);
productRouter.post(
  "/",
  validateRequest(createProductSchema, "body"),
  addProduct,
);
productRouter.patch(
  "/:id",
  validateRequest(productIdParamsSchema, "params"),
  validateRequest(updateProductSchema, "body"),
  editProduct,
);
productRouter.delete(
  "/:id",
  validateRequest(productIdParamsSchema, "params"),
  removeProduct,
);
