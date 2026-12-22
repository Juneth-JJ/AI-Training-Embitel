import mongoose from "mongoose";

function redactValue(message: string, value: string): string {
  if (!value) {
    return message;
  }

  const escapedValue = value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return message.replace(new RegExp(escapedValue, "gi"), "[REDACTED]");
}

function sanitizeErrorMessage(message: string, uri: string): string {
  let sanitized = message.replace(
    /mongodb(?:\+srv)?:\/\/[^\s"'<>]+/gi,
    "[MongoDB connection string redacted]",
  );
  const credentialMatch = uri.match(/^mongodb(?:\+srv)?:\/\/([^@/?#]+)@/i);

  if (credentialMatch) {
    const credentialParts = credentialMatch[1].split(":");
    for (const credential of [credentialMatch[1], ...credentialParts]) {
      sanitized = redactValue(sanitized, credential);
      try {
        sanitized = redactValue(sanitized, decodeURIComponent(credential));
      } catch {
        // Keep the encoded credential redacted even if it is not valid URI encoding.
      }
    }
  }

  return sanitized;
}

function classifyConnectionError(errorName: string, message: string): string {
  const details = `${errorName} ${message}`.toLowerCase();

  if (/authentication|auth failed|bad auth|code 18|sasl/.test(details)) {
    return "Authentication failure";
  }
  if (/enotfound|eai_again|querysrv|\bsrv\b|dns|name resolution/.test(details)) {
    return "DNS/SRV resolution failure";
  }
  if (/etimedout|timed?\s*out|timeout/.test(details)) {
    return "Connection timeout";
  }
  if (
    /econnrefused|econnreset|ehostunreach|enetunreach|network|socket|connect|not whitelisted|not allowed|ip access|allowlist/.test(
      details,
    )
  ) {
    return "Network access/connectivity failure";
  }
  return "Unclassified connection failure";
}

export async function connectToDatabase(): Promise<void> {
  const uri = process.env.MONGODB_URI?.trim();

  if (!uri) {
    throw new Error("MONGODB_URI environment variable is required.");
  }

  try {
    await mongoose.connect(uri);
  } catch (error: unknown) {
    const errorName = error instanceof Error ? error.name : "UnknownError";
    const originalMessage = error instanceof Error ? error.message : String(error);
    const message = sanitizeErrorMessage(originalMessage, uri);
    const category = classifyConnectionError(errorName, message);

    console.error("MongoDB connection diagnostic:", {
      name: errorName,
      message,
      category,
    });
    throw new Error(
      "MongoDB connection failed. Verify MONGODB_URI and Atlas network access.",
    );
  }
}
