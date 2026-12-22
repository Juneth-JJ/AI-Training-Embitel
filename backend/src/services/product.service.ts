import type {
  CreateProductInput,
  UpdateProductInput,
} from "../validators/product.validator";
import { ProductModel } from "../models/product.model";

export function getProducts() {
  return ProductModel.find().exec();
}

export function getProductById(id: string) {
  return ProductModel.findById(id).exec();
}

export function createProduct(input: CreateProductInput) {
  return ProductModel.create(input);
}

export function updateProduct(id: string, input: UpdateProductInput) {
  return ProductModel.findByIdAndUpdate(id, input, {
    new: true,
    runValidators: true,
  }).exec();
}

export function deleteProduct(id: string) {
  return ProductModel.findByIdAndDelete(id).exec();
}
