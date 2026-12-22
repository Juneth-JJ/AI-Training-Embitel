import { z } from "zod";

const productFields = {
  name: z.string().trim().min(1),
  description: z.string().trim().min(1),
  price: z.number().finite().min(0),
  imageUrl: z.string().optional(),
  category: z.string().trim().min(1),
  stock: z.number().int().min(0),
};

export const createProductSchema = z.object(productFields).strict();

export const updateProductSchema = z
  .object(productFields)
  .partial()
  .strict()
  .refine((product) => Object.keys(product).length > 0, {
    message: "At least one product field must be provided.",
  });

export const productIdParamsSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid product ID."),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
