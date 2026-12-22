import { z } from "zod";

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ID.")
  .toLowerCase();

const orderItemSchema = z
  .object({
    productId: objectIdSchema,
    quantity: z.number().int().positive().refine(Number.isSafeInteger, {
      message: "Quantity must be a safe integer.",
    }),
  })
  .strict();

const orderItemsSchema = z
  .array(orderItemSchema)
  .min(1)
  .superRefine((items, context) => {
    const productIds = new Set<string>();

    for (const [index, item] of items.entries()) {
      if (productIds.has(item.productId)) {
        context.addIssue({
          code: "custom",
          path: [index, "productId"],
          message: "Duplicate product IDs are not allowed.",
        });
      }
      productIds.add(item.productId);
    }
  });

export const createOrderSchema = z
  .object({
    customerName: z.string().trim().min(1),
    customerEmail: z.string().trim().email(),
    customerPhoneNumber: z.string().trim().min(1),
    deliveryAddress: z
      .object({
        addressLine1: z.string().trim().min(1),
        addressLine2: z.string().trim().optional(),
        city: z.string().trim().min(1),
        state: z.string().trim().min(1),
        postalCode: z.string().trim().min(1),
        country: z.string().trim().min(1),
      })
      .strict(),
    items: orderItemsSchema,
  })
  .strict();

export const orderIdParamsSchema = z.object({ id: objectIdSchema });

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
