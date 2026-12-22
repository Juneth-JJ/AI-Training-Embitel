import express from "express";
import { ApiError } from "./middleware/api-error";
import { errorHandler } from "./middleware/error-handler";
import { orderRouter } from "./routes/order.routes";
import { productRouter } from "./routes/product.routes";

export const app = express();

app.use(express.json());

app.get("/api/v1/health", (_request, response) => {
  response.status(200).json({ status: "ok" });
});

app.use("/api/v1/products", productRouter);
app.use("/api/v1/orders", orderRouter);
app.use((_request, _response, next) => {
  next(new ApiError(404, "Endpoint not found."));
});
app.use(errorHandler);
