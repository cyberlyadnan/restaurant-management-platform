# Building a mobile app on the Growth Restro API

Base address: `https://<your address>/api/v1`. Interactive docs are at
`/api/docs` on the API port when the server is not in production mode. Request
and reply types are in `packages/types`, which a TypeScript app can import.
`apps/mobile` is a React Native staff app that already uses everything below.

## Staff sign-in

Send `X-Client: native` to get the token in the reply. Browsers get a cookie instead.

```http
POST /auth/login
X-Client: native

{ "email": "owner@demo.local", "password": "..." }
```

Keep the token in the phone's secure storage and send
`Authorization: Bearer <token>` with every request. A 401 means sign in again.

## First calls

| Call | Gives you |
|---|---|
| `GET /auth/me` | The person, their role and `permissions` |
| `GET /entitlements` | The plan's `features`. Hide what is not in the list |
| `GET /branches` | Outlets. Most calls need `?branchId=` |

The server checks permissions and plan on every call: `403` means the role or
the plan does not allow it. In a client's own copy, a feature outside their plan
answers `404`.

## Everyday work

| Screen | Calls |
|---|---|
| Home | `GET /dashboard/overview` |
| Tables | `GET /tables/floors` |
| Menu | `GET /menu/categories`, `GET /menu/items` |
| New order | `POST /orders`, `POST /orders/:id/items` |
| Bill | `POST /orders/:id/checkout`, `POST /orders/:id/payments` |
| Past bills | `GET /orders/history` |
| Kitchen | see the KDS section in `/api/docs` |

Money is worked out on the server. Send dishes, quantities and offer codes;
show the totals that come back.

## Guest app

No sign-in. The table card's address ends in a token.

| Call | Use |
|---|---|
| `GET /public/menu/:qrToken` | Menu and table |
| `POST /public/menu/:qrToken/order` | Send an order |
| `GET /public/menu/:qrToken/status` | Follow it |
| `POST /public/menu/:qrToken/requests` | Call a waiter, ask for water or the bill |
| `GET /public/bills/:token` | The digital bill |

## Live updates

Socket.IO on the API port:

```ts
io(server, { query: { branchId }, auth: { token } });
```

The server closes the connection if the token or outlet is wrong. Treat each
event as "fetch this again", and refetch after a reconnect.
