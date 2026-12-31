# DigiKey-Style Product Catalog Frontend

A **React + Vite + JavaScript + TanStack Query** frontend project inspired by the DigiKey Developer Portal layout, with client-side Excel BOM parsing and automatic DigiKey OAuth2 token handling.

## Features

- **Product Catalog Page (`/`)**
  - Clean empty state by default prompting keyword search or Excel upload.
  - Top-left **Search Bar** with debounced input wired to the `useSearchProducts` TanStack Query mutation (`POST /products/v4/search/keyword?includes=<query>`).
  - **Upload Excel Button** directly beside the search bar (accepts `.xlsx`, `.xls`, `.csv`) that parses spreadsheets directly in the browser—no backend upload call required.
- **Client-Side Excel Parsing & Persistence (`src/utils/excelParser.js`)**
  - Powered by **SheetJS (`xlsx`)** to read `.xlsx`, `.xls`, and `.csv` files on the frontend.
  - Scans the first 15 rows to locate the header row automatically and matches common header aliases for 3 fields:
    - **Part Code** (`Part Code`, `MPN`, `Part Number`, `Mfr Part No`, `DigiKey Part Number`, `SKU`, `P/N`, etc.)
    - **Part Name** (`Part Name`, `Description`, `Item Name`, `Component`, `Title`, etc.)
    - **Quantity** (`Quantity`, `Qty`, `Order Qty`, `Req Qty`, `Pcs`, `Count`, `Units`, etc.)
  - Stores parsed records in `localStorage` (`uploadedExcelData`) so data persists across re-renders and page refreshes.
  - Automatically navigates to `/uploaded-data` after parsing succeeds.
- **Uploaded Excel Data Page (`/uploaded-data`)**
  - Reads parsed data from route state or falls back to `localStorage`.
  - Displays the extracted **Part Code**, **Part Name**, and **Quantity** columns with live filtering, sorting (numeric sorting for Quantity), upload summary cards (source file, total rows, total quantity, timestamp), **Replace Excel**, and **Clear** controls.
- **TanStack Query v5 & DigiKey OAuth2 Interceptor**
  - `QueryClientProvider` and `ReactQueryDevtools` configured in `src/main.jsx`.
  - Centralized Axios client in `src/api/catalogApi.js` with request/response interceptors that:
    - Request a DigiKey OAuth2 `client_credentials` token using a separate `axios.post` call (avoiding interceptor loops).
    - Cache `accessToken` and `accessTokenExpiresAt` in `localStorage` (with a 30-second expiry buffer).
    - Deduplicate concurrent token requests and automatically refresh + retry once on `401 Unauthorized`.

## Quick Start

```bash
npm install
cp .env.example .env
npm run dev
