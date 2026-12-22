---
applyTo: "frontend/src/**/*.ts,frontend/src/**/*.tsx,frontend/src/**/*.css"
---

# Frontend source guidance

## App Router and React
- Keep route entries under `src/app`, reusable UI under `src/components`, and shared cart state under `src/context`.
- Follow existing route patterns. Dynamic route params are asynchronous; await them before passing IDs to components.
- Use client components only when hooks, event handlers, or browser APIs are needed.
- Keep TypeScript strict: type props and API data, use explicit states for asynchronous UI, and avoid `any`.

## Components and styling
- Keep component styles in paired CSS Modules. Reserve `src/app/globals.css` for global styles and shared tokens.
- Follow the existing design system and styling conventions; avoid unnecessary visual changes. Keep layouts responsive and prevent horizontal overflow on mobile.

## API and UI states
- Use the shared helpers in `src/lib/api.ts` and types in `src/types/api.ts`; use the same-origin `/api/v1` paths handled by the Next.js rewrite.
- Do not duplicate API response parsing or expose the backend URL to browser code.
- Preserve explicit loading, error, and empty states. When fetching in effects, handle cancellation and stale requests.

## Accessibility
- Use semantic HTML, associated form labels, meaningful image alt text, and status or alert roles where appropriate.
- Preserve visible keyboard focus and ensure controls remain usable at mobile widths.

## Commerce safeguards
- Keep cart storage limited to product IDs and quantities; fetch current product data for display.
- The backend is authoritative for product prices, stock validation, and order totals. Frontend calculations are estimates only and must never be trusted as authoritative.
- Send no prices or totals when creating orders; clear the cart only after successful order creation, and display confirmation data from the retrieved backend order.

## Validation
- From `frontend/`, run `npm run lint`, `npx tsc --noEmit`, and `npm run build`.
