# Everyday Goods — Technical Documentation

This document describes the current repository implementation and local operating model. Source paths and commands correspond to the monorepo as implemented.

## 1. Project Overview

Everyday Goods is a small e-commerce application with a Next.js storefront and a TypeScript/Express API backed by MongoDB Atlas. The current customer flow is:

1. Browse the product collection and individual product details.
2. Add products to a cart that persists IDs and quantities in browser Local Storage.
3. Enter customer and delivery details at checkout.
4. Submit product IDs and quantities to the backend to create an order.
5. Retrieve and display the saved order snapshot and backend-calculated total.

The storefront formats prices as INR. It does not provide authentication or payment gateway integration. Order pricing and stock availability are authoritative on the backend.

## 2. Technical Architecture

The repository has separate `frontend/` and `backend/` Node projects. Each has a `package.json` and lockfile, so install and run commands are executed independently in each directory.

```text
ecommerce-app/
├── .github/
│   └── workflows/
│       └── ci.yml
├── backend/
│   ├── .env.example
│   └── src/
│       ├── config/database.ts
│       ├── controllers/
│       ├── middleware/
│       ├── models/
│       ├── routes/
│       ├── services/
│       ├── validators/
│       ├── app.ts
│       └── server.ts
├── docs/TECHNICAL_DOCUMENTATION.md
└── frontend/
    ├── .env.example
    ├── next.config.ts
    └── src/
        ├── app/
        ├── components/
        ├── context/cart-context.tsx
        ├── lib/api.ts
        ├── lib/format-price.ts
        └── types/api.ts
```

**Request path:** Browser components call the typed helpers in `frontend/src/lib/api.ts` using relative `/api/v1/...` URLs. `frontend/next.config.ts` defines a rewrite from `/api/v1/:path*` to `${BACKEND_API_URL}/api/v1/:path*`; its local default is `http://localhost:4000`. The backend mounts routers in `backend/src/app.ts`, validates request bodies or route parameters with Zod, then calls controllers and services. Services perform database operations through Mongoose models.

**Order flow:** `POST /api/v1/orders` receives customer and delivery details plus `{ productId, quantity }` items. The order service loads product records and prices, verifies all products exist and have sufficient stock, computes money in integer paise, conditionally decrements stock, and creates an order with product-name and unit-price snapshots. The sequential stock updates and order creation share one Mongoose transaction. A transaction-capable MongoDB deployment is required; MongoDB Atlas replica-set or sharded deployments provide transaction support.

**Frontend routes:** `frontend/src/app/page.tsx` renders the storefront; `products/[id]/page.tsx`, `cart/page.tsx`, `checkout/page.tsx`, and `orders/[id]/page.tsx` render product details, cart, checkout, and order confirmation. Reusable UI lives in `frontend/src/components/`. The cart reducer/context in `frontend/src/context/cart-context.tsx` stores only product IDs and quantities. Cart and checkout displays fetch current product data instead of trusting stored prices or stock.

## 3. Installation and Configuration

**Prerequisites:** Windows PowerShell, Node.js 22 LTS with npm, and MongoDB Atlas credentials for local backend operation. The backend loads `dotenv/config` in `backend/src/server.ts`, reads configuration, connects to MongoDB, and only then starts listening. If the database connection fails, the API server does not start.

From the repository root, create local environment files from the checked-in templates:

```powershell
Copy-Item .\backend\.env.example .\backend\.env
Copy-Item .\frontend\.env.example .\frontend\.env.local
```

The backend template contains `PORT` and `MONGODB_URI`. Edit `backend\.env` locally; for the default port, configure it as:

```dotenv
PORT=4000
MONGODB_URI=<your MongoDB Atlas connection URI>
```

The server uses port `4000` when `PORT` is unset or empty. The Atlas URI must be kept private. Configure the Atlas database user and network access for the development environment, and use a deployment that supports transactions for order creation.

The frontend template contains:

```dotenv
BACKEND_API_URL=http://localhost:4000
```

This value matches the local Next.js rewrite destination. It is read by the Next.js configuration on the server and is intentionally not prefixed with `NEXT_PUBLIC_`. If the API host or port differs, update `BACKEND_API_URL`. The browser continues to call the same-origin `/api/v1/...` path.

The root `.gitignore` excludes `.env` and `.env.*` files, except `.env.example` templates. Do not copy real credentials into the templates or commit local environment files.

Use two PowerShell terminals opened at the repository root.

**Backend terminal:**

```powershell
Set-Location .\backend
npm ci
npm run dev
```

The `dev` script runs `tsx watch src/server.ts`; by default the API listens on `http://localhost:4000`.

**Frontend terminal:**

```powershell
Set-Location .\frontend
npm ci
npm run dev
```

The frontend runs at `http://localhost:3000`. Its npm scripts are `dev`, `lint`, `build`, and `start`; the backend scripts are `dev`, `typecheck`, `build`, and `start`. Production build output is generated by each package's existing `build` script.

## 4. API Documentation

The Express app is mounted under `/api/v1`. The Next.js development server proxies matching frontend paths to the configured backend URL. Successful product and order endpoints use a `{ "data": value }` response; `/api/v1/health` is the exception and returns `{ "status": "ok" }`.

| Method | Path | Request validation and behavior | Success |
| --- | --- | --- | --- |
| `GET` | `/api/v1/health` | No request body; health response | `200` |
| `GET` | `/api/v1/products` | Returns all product documents | `200`, `{ "data": [...] }` |
| `GET` | `/api/v1/products/:id` | Requires a 24-character hexadecimal MongoDB ID | `200`, `{ "data": product }` |
| `POST` | `/api/v1/products` | Strict product body; required fields listed below | `201`, `{ "data": product }` |
| `PATCH` | `/api/v1/products/:id` | Valid ID and non-empty strict partial product body | `200`, `{ "data": product }` |
| `DELETE` | `/api/v1/products/:id` | Valid product ID; returns the deleted document | `200`, `{ "data": product }` |
| `POST` | `/api/v1/orders` | Strict customer/address/items body; no client prices or total | `201`, `{ "data": order }` |
| `GET` | `/api/v1/orders/:id` | Requires a 24-character hexadecimal MongoDB ID | `200`, `{ "data": order }` |

**Product request fields:** `name`, `description`, `price`, `category`, and `stock` are required on create. `imageUrl` is an optional string. Text fields are trimmed and `name`, `description`, and `category` cannot be blank. `price` must be a finite number greater than or equal to zero; `stock` must be a non-negative integer. PATCH accepts one or more of these fields, validates provided values, and rejects an empty object.

```json
{
  "name": "Sample Product",
  "description": "A product description.",
  "price": 1250.5,
  "imageUrl": "https://example.com/product.jpg",
  "category": "Home",
  "stock": 10
}
```

**Order request fields:** `customerName`, `customerEmail`, `customerPhoneNumber`, `deliveryAddress`, and a non-empty `items` array. The address requires `addressLine1`, `city`, `state`, `postalCode`, and `country`; `addressLine2` is optional. Each item requires a valid MongoDB `productId` and a positive safe-integer `quantity`. Duplicate product IDs are rejected. Prices, unit prices, and totals are not accepted from the client.

```json
{
  "customerName": "Sample Customer",
  "customerEmail": "customer@example.com",
  "customerPhoneNumber": "0000000000",
  "deliveryAddress": {
    "addressLine1": "123 Example Street",
    "addressLine2": "",
    "city": "Example City",
    "state": "Example State",
    "postalCode": "000000",
    "country": "India"
  },
  "items": [
    {
      "productId": "000000000000000000000002",
      "quantity": 2
    }
  ]
}
```

Order responses contain an `_id`, customer fields, delivery address, item snapshots (`productId`, `productName`, `unitPrice`, `quantity`), `totalAmount`, `status`, and timestamps. The initial status is `pending`; supported statuses are `pending`, `processing`, `shipped`, `delivered`, and `cancelled`. Monetary values in responses are rupees.

**Error responses:** The normal shape is `{ "error": { "message": "..." } }`. Zod request errors can also include `details`, an array of issue paths and messages. The centralized handler returns `400` for invalid input, invalid IDs, and malformed JSON; `404` for unknown endpoints or missing products/orders; `409` for duplicate-key conflicts or insufficient stock; `413` for oversized JSON bodies; and a generic `500` response for unexpected errors. Internal database details are not returned.

## 5. Database Structure

MongoDB Atlas is connected through Mongoose in `backend/src/config/database.ts`. The URI is read from `MONGODB_URI`; no database connection is initiated by the frontend. Both Mongoose schemas use `{ timestamps: true }`, which adds `createdAt` and `updatedAt`. Mongoose also supplies `_id` and the default version key `__v`.

**Product model (`backend/src/models/product.model.ts`):**

| Field | Type | Constraints |
| --- | --- | --- |
| `name` | String | Required, trimmed |
| `description` | String | Required, trimmed |
| `price` | Number | Required, finite, minimum `0` |
| `imageUrl` | String | Optional |
| `category` | String | Required, trimmed |
| `stock` | Number | Required, integer, minimum `0` |
| `createdAt`, `updatedAt` | Date | Mongoose timestamps |

**Order model (`backend/src/models/order.model.ts`):**

| Field | Type | Constraints and purpose |
| --- | --- | --- |
| `customerName` | String | Required, trimmed |
| `customerEmail` | String | Required, trimmed and lowercased |
| `customerPhoneNumber` | String | Required, trimmed |
| `deliveryAddress` | Embedded object | Required; `addressLine1`, `city`, `state`, `postalCode`, and `country` required; `addressLine2` optional |
| `items` | Embedded array | At least one item; item subdocuments have no separate `_id` |
| `items[].productId` | ObjectId | Required reference to `Product` |
| `items[].productName` | String | Required product-name snapshot |
| `items[].unitPrice` | Number | Required finite non-negative price snapshot |
| `items[].quantity` | Number | Required positive safe integer |
| `totalAmount` | Number | Required finite non-negative total |
| `status` | String | Required enum; default `pending` |
| `createdAt`, `updatedAt` | Date | Mongoose timestamps |

Order creation fetches product data from MongoDB and records each product's name and unit price in the order document. It converts prices to integer paise for multiplication and addition, then stores rupee-denominated numbers. Stock updates use a conditional `stock >= quantity` filter. Those updates and order insertion run sequentially in one Mongoose transaction; an exception aborts the transaction so stock and order data do not commit partially.

## 6. Frontend and Backend Technology Stack

The versions below come from the `packages` entries in each lockfile and represent the currently resolved direct dependencies. Package manifests may specify semver ranges.

| Package area | Dependency | Resolved version |
| --- | --- | --- |
| Frontend runtime | Next.js | `16.5.3` |
| Frontend runtime | React / React DOM | `19.3.1` / `19.3.1` |
| Frontend tooling | TypeScript | `5.9.3` |
| Frontend tooling | ESLint / `eslint-config-next` | `10.17.0` / `16.5.3` |
| Frontend type packages | `@types/node`, `@types/react`, `@types/react-dom` | `20.19.43`, `19.3.4`, `19.3.0` |
| Backend runtime | Express | `5.3.0` |
| Backend runtime | Mongoose | `9.13.6` |
| Backend runtime | Zod | `4.6.7` |
| Backend runtime | dotenv | `16.6.1` |
| Backend tooling | TypeScript / tsx | `5.9.3` / `4.23.16` |
| Backend tooling | `@types/express` / `@types/node` | `5.0.6` / `22.20.8` |
| Runtime in CI | Node.js | `22` |

The frontend is a Next.js App Router application styled with CSS Modules. Its shared API client unwraps the `{ data }` response envelope and reports safe API/network errors. Prices are formatted with the `en-IN` locale and INR currency. The cart context and reducer persist only `{ productId, quantity }` records to Local Storage and retrieve current product details from the API for display.

The backend uses Express 5, Mongoose, Zod, and strict TypeScript. Its request flow is route → validation middleware → controller → service → Mongoose model. The database connection is started from `backend/src/server.ts` before listening; the frontend does not connect to MongoDB.

## 7. CI/CD

`.github/workflows/ci.yml` is the repository's GitHub Actions continuous-integration workflow. It triggers for:

- Pushes to `master` and `development`.
- Pull requests targeting `master` and `development`.

The `frontend` and `backend` jobs run independently on `ubuntu-latest`, use Node.js 22, and have 20-minute timeouts. `actions/setup-node@v4` caches npm data using the corresponding lockfile (`frontend/package-lock.json` or `backend/package-lock.json`). Workflow token permissions are restricted to `contents: read`.

The frontend job runs `npm ci`, `npm run lint`, `npx tsc --noEmit`, and `npm run build` from `frontend/`. The backend job runs `npm ci`, `npm run typecheck`, and `npm run build` from `backend/`. The backend CI commands compile and type-check code without starting `server.ts`, so the workflow does not need a MongoDB URI or live Atlas connection. The workflow contains no deployment step and does not pass application credentials or environment variables to jobs.
