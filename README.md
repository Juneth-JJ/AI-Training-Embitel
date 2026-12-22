# Everyday Goods

A responsive e-commerce storefront backed by a TypeScript/Express API and MongoDB Atlas. The application supports product browsing, a browser-persisted cart, checkout, transactional order creation, and order confirmation.

## 1. Project Overview

Everyday Goods is a monorepo with an independently installed Next.js frontend and Express backend. The frontend requests data through a same-origin Next.js rewrite; the backend owns product and order data and connects to MongoDB Atlas.

The storefront includes product listing and detail pages, a shopping cart, checkout, and order retrieval. Order prices and stock are validated and calculated by the backend. The project does not include authentication or payment processing.

See [detailed technical documentation](docs/TECHNICAL_DOCUMENTATION.md) for implementation details.

## 2. Technical Architecture

```text
Browser
  └── Next.js App Router (port 3000)
        └── /api/v1/* rewrite
              └── Express API (port 4000)
                    └── Mongoose
                          └── MongoDB Atlas
```

The frontend calls relative `/api/v1/...` paths. `frontend/next.config.ts` forwards those paths to the server-only `BACKEND_API_URL` target. The backend validates requests with Zod, routes them through controllers and services, and accesses MongoDB through Mongoose models.

```text
ecommerce-app/
├── .github/workflows/ci.yml
├── backend/
│   ├── .env.example
│   └── src/
│       ├── config/       # MongoDB connection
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
        ├── app/          # Home, product, cart, checkout, order pages
        ├── components/
        ├── context/      # Cart state and Local Storage
        ├── lib/          # API client and currency formatting
        └── types/
```

## 3. Installation and Configuration

**Prerequisites:** Windows PowerShell, Node.js 22 LTS, npm, and a MongoDB Atlas deployment with transaction support. The backend connects to MongoDB before it starts listening.

From the repository root, create local environment files:

```powershell
Copy-Item .\backend\.env.example .\backend\.env
Copy-Item .\frontend\.env.example .\frontend\.env.local
```

Edit `backend\.env` and set:

```dotenv
PORT=4000
MONGODB_URI=<your MongoDB Atlas connection URI>
```

`PORT` is optional; the backend defaults to `4000`. Keep the Atlas URI private. The root `.gitignore` excludes `.env` files while allowing the example templates to be committed.

`frontend\.env.local` may use:

```dotenv
BACKEND_API_URL=http://localhost:4000
```

This is the existing local default. `BACKEND_API_URL` is read by the Next.js server configuration and is not a `NEXT_PUBLIC_` browser variable. If the backend uses a different host or port, update this value accordingly.

Start the backend and frontend in separate PowerShell terminals, each opened at the repository root:

```powershell
Set-Location .\backend
npm ci
npm run dev
```

```powershell
Set-Location .\frontend
npm ci
npm run dev
```

Open `http://localhost:3000`. The backend serves the API on port `4000` by default. Each package has its own `package-lock.json` and must be installed from its own directory.

## 4. API Documentation

The API base path is `/api/v1`. Successful product and order responses use a `{ "data": ... }` envelope; the health route returns `{ "status": "ok" }`.

| Method | Endpoint | Purpose | Success |
| --- | --- | --- | --- |
| `GET` | `/api/v1/health` | Check backend health | `200` |
| `GET` | `/api/v1/products` | Retrieve all products | `200` |
| `GET` | `/api/v1/products/:id` | Retrieve a product by MongoDB ObjectId | `200` |
| `POST` | `/api/v1/products` | Create a product | `201` |
| `PATCH` | `/api/v1/products/:id` | Update one or more product fields | `200` |
| `DELETE` | `/api/v1/products/:id` | Delete a product | `200` |
| `POST` | `/api/v1/orders` | Create an order and reduce stock | `201` |
| `GET` | `/api/v1/orders/:id` | Retrieve an order by MongoDB ObjectId | `200` |

Product creation requires `name`, `description`, `price`, `category`, and `stock`; `imageUrl` is optional. Price must be finite and non-negative. Stock must be a non-negative integer. PATCH accepts a non-empty subset of those fields. Inputs are strict, so unknown properties are rejected.

Example product request:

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

Order creation accepts customer details, a structured delivery address, and product IDs with quantities. The client must not send product prices or a total; the backend reads current product data, checks availability, calculates the total, stores item snapshots, and updates stock in a MongoDB transaction.

Example order request:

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

Responses for product and order routes contain a Mongoose document in `data`. Errors use `{ "error": { "message": "..." } }`; validation errors may also include a `details` array. Invalid input and IDs return `400`, missing resources and endpoints return `404`, duplicate-key or insufficient-stock conflicts return `409`, oversized JSON returns `413`, and unexpected errors return `500`.

## 5. Database Structure

Mongoose connects to MongoDB Atlas using `MONGODB_URI`. The `Product` and `Order` schemas enable automatic `createdAt` and `updatedAt` timestamps.

| Model | Fields |
| --- | --- |
| `Product` | `name`, `description`, `category` (required trimmed strings); `price` (finite number, minimum 0); `stock` (integer, minimum 0); optional `imageUrl`; timestamps |
| `Order` | `customerName`, `customerEmail`, `customerPhoneNumber`; embedded `deliveryAddress`; `items` with product ID, product-name snapshot, unit-price snapshot, and quantity; `totalAmount`; `status`; timestamps |

Order status starts as `pending` and is constrained to `pending`, `processing`, `shipped`, `delivered`, or `cancelled`. Monetary values are returned and stored in rupees; order calculations use integer paise internally. Item `productId` values reference products, while the name and unit price are snapshots for the order history.

## 6. Frontend and Backend Technology Stack

Versions below are resolved versions in the committed lockfiles.

| Area | Technology |
| --- | --- |
| Frontend | Next.js `16.5.3`, React `19.3.1`, React DOM `19.3.1`, TypeScript `5.9.3` |
| Frontend tooling | ESLint `10.17.0`, `eslint-config-next` `16.5.3` |
| Frontend type packages | `@types/node` `20.19.43`, `@types/react` `19.3.4`, `@types/react-dom` `19.3.0` |
| Backend | Node.js `22` in CI, Express `5.3.0`, TypeScript `5.9.3` |
| Backend data and validation | Mongoose `9.13.6`, Zod `4.6.7`, dotenv `16.6.1` |
| Database | MongoDB Atlas |

The frontend uses the Next.js App Router and CSS Modules. Its cart context persists only product IDs and quantities in browser Local Storage; product details are fetched from the backend. The backend separates routes, validation middleware, controllers, services, and Mongoose models.

## 7. CI/CD

The GitHub Actions workflow at `.github/workflows/ci.yml` runs on pushes to `master` and `development`, and on pull requests targeting either branch. Two independent Ubuntu jobs use Node.js 22, npm caching keyed by each package lockfile, 20-minute timeouts, and read-only repository contents permissions.

The frontend job runs `npm ci`, `npm run lint`, `npx tsc --noEmit`, and `npm run build`. The backend job runs `npm ci`, `npm run typecheck`, and `npm run build`. The workflow does not connect to MongoDB, require application credentials, run deployment steps, or change application data.
