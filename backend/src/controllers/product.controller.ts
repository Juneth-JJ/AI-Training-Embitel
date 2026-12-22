import type { RequestHandler } from "express";
import { ApiError } from "../middleware/api-error";
import {
  createProduct,
  deleteProduct,
  getProductById,
  getProducts,
  updateProduct,
} from "../services/product.service";
import type {
  CreateProductInput,
  UpdateProductInput,
} from "../validators/product.validator";

type ProductIdParams = { id: string };

export const listProducts: RequestHandler = async (_request, response) => {
  const products = await getProducts();
  response.status(200).json({ data: products });
};

export const readProduct: RequestHandler<ProductIdParams> = async (
  request,
  response,
) => {
  const product = await getProductById(request.params.id);
  if (!product) {
    throw new ApiError(404, "Product not found.");
  }
  response.status(200).json({ data: product });
};

export const addProduct: RequestHandler<
  Record<string, never>,
  unknown,
  CreateProductInput
> = async (request, response) => {
  const product = await createProduct(request.body);
  response.status(201).json({ data: product });
};

export const editProduct: RequestHandler<
  ProductIdParams,
  unknown,
  UpdateProductInput
> = async (request, response) => {
  const product = await updateProduct(request.params.id, request.body);
  if (!product) {
    throw new ApiError(404, "Product not found.");
  }
  response.status(200).json({ data: product });
};

export const removeProduct: RequestHandler<ProductIdParams> = async (
  request,
  response,
) => {
  const product = await deleteProduct(request.params.id);
  if (!product) {
    throw new ApiError(404, "Product not found.");
  }
  response.status(200).json({ data: product });
};
