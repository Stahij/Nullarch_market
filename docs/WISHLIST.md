# Customer wishlist

Nullarch Market uses Mercur's official wishlist block. Wishlist entries are associated with the authenticated customer and stored in PostgreSQL.

## Store API

- `GET /store/wishlist` — list the current customer's saved products
- `POST /store/wishlist` with `{ "reference": "product", "reference_id": "<product-id>" }` — save a product
- `DELETE /store/wishlist/product/<product-id>` — remove a saved product

These routes require customer authentication and a publishable key. The API middleware applies product visibility, sales-channel and pricing context. A first-time customer with no saved items receives an empty product list.

## Database

The block adds a wishlist module and customer/product links. CI generates and commits the module migration when the block is first installed. After PostgreSQL is provisioned, run the Medusa migration command from `packages/api` before enabling wishlist operations:

```bash
bun run medusa db:migrate
```

No demo products or sample wishlist entries are inserted.
