import "dotenv/config";
import { app } from "./app";
import { connectToDatabase } from "./config/database";

const port = Number(process.env.PORT || 4000);

async function startServer(): Promise<void> {
  await connectToDatabase();

  app.listen(port, () => {
    console.log(`Backend listening on port ${port}`);
  });
}

void startServer().catch((error: unknown) => {
  const message =
    error instanceof Error ? error.message : "MongoDB connection failed.";
  console.error(message);
  process.exitCode = 1;
});
