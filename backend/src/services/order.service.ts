import mongoose, { Types } from "mongoose";
import { OrderModel, type Order } from "../models/order.model";
import { ProductModel } from "../models/product.model";
import { ApiError } from "../middleware/api-error";
import type { CreateOrderInput } from "../validators/order.validator";

const MAX_SAFE_MINOR_UNITS = BigInt(Number.MAX_SAFE_INTEGER);

function priceToPaise(price: number): bigint {
  if (!Number.isFinite(price) || price < 0) {
    throw new Error("Stored product price is invalid.");
  }

  const match = price
    .toString()
    .match(/^(\d+)(?:\.(\d+))?(?:e([+-]?\d+))?$/i);
  if (!match) {
    throw new Error("Stored product price is invalid.");
  }

  const fractionalPart = match[2] ?? "";
  const digits = BigInt(`${match[1]}${fractionalPart}`);
  const decimalShift =
    Number(match[3] ?? 0) - fractionalPart.length + 2;

  if (decimalShift >= 0) {
    return digits * 10n ** BigInt(decimalShift);
  }

  const divisor = 10n ** BigInt(-decimalShift);
  const wholePaise = digits / divisor;
  const remainder = digits % divisor;
  return remainder * 2n >= divisor ? wholePaise + 1n : wholePaise;
}

function paiseToRupees(paise: bigint): number {
  if (paise > MAX_SAFE_MINOR_UNITS) {
    throw new ApiError(400, "Order amount exceeds the supported limit.");
  }
  return Number(paise) / 100;
}

export async function createOrder(input: CreateOrderInput) {
  const session = await mongoose.startSession();

  try {
    const order = await session.withTransaction(async () => {
      const requestedProducts = input.items.map(
        (item) => new Types.ObjectId(item.productId),
      );
      const products = await ProductModel.find({
        _id: { $in: requestedProducts },
      })
        .session(session)
        .exec();
      const productsById = new Map(
        products.map((product) => [product._id.toString(), product]),
      );

      const missingProduct = input.items.some(
        (item) => !productsById.has(item.productId),
      );
      if (missingProduct) {
        throw new ApiError(404, "One or more products were not found.");
      }

      let totalPaise = 0n;
      const items: Order["items"] = input.items.map((item) => {
        const product = productsById.get(item.productId);
        if (!product) {
          throw new Error("Validated product lookup was inconsistent.");
        }
        if (product.stock < item.quantity) {
          throw new ApiError(409, "Insufficient stock for one or more products.");
        }

        const unitPricePaise = priceToPaise(product.price);
        if (unitPricePaise > MAX_SAFE_MINOR_UNITS) {
          throw new Error("Stored product price exceeds the supported limit.");
        }

        totalPaise += unitPricePaise * BigInt(item.quantity);
        if (totalPaise > MAX_SAFE_MINOR_UNITS) {
          throw new ApiError(400, "Order amount exceeds the supported limit.");
        }

        return {
          productId: product._id,
          productName: product.name,
          unitPrice: Number(unitPricePaise) / 100,
          quantity: item.quantity,
        };
      });

      for (const item of input.items) {
        const updatedProduct = await ProductModel.findOneAndUpdate(
          {
            _id: new Types.ObjectId(item.productId),
            stock: { $gte: item.quantity },
          },
          { $inc: { stock: -item.quantity } },
          { new: true, session },
        ).exec();

        if (!updatedProduct) {
          throw new ApiError(409, "Insufficient stock for one or more products.");
        }
      }

      const [createdOrder] = await OrderModel.create(
        [
          {
            ...input,
            items,
            totalAmount: Number(totalPaise) / 100,
            status: "pending",
          },
        ],
        { session },
      );
      return createdOrder;
    });

    if (!order) {
      throw new Error("Order transaction completed without an order.");
    }

    return order;
  } finally {
    await session.endSession();
  }
}

export function getOrderById(id: string) {
  return OrderModel.findById(id).exec();
}
