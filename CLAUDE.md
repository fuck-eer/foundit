# CLAUDE.md

## Project Overview

**FoundIt** — QR code-based lost & found system. Owners generate QR codes for items; finders scan them to initiate option-based chat conversations with owners to coordinate returns via Shiprocket hyperlocal delivery.

### Core Flows

1. **Owner**: Sign Up → Add Address → Generate QR → Print/Attach to Items
2. **Finder**: Scan QR → Token created (captures IP/device, no auth needed) → Token page (auth gate) → Start Chat → Select Options
3. **Return**: Owner accepts → Finder selects pickup address → Owner selects delivery address → Check serviceability → Create Shiprocket order → Track → Complete

---

## Commands

```bash
npm run dev            # Dev server (Turbopack)
npm run build          # Production build (Turbopack)
npm run lint           # ESLint
npm run db:generate    # Generate Drizzle migrations
npm run db:migrate     # Apply migrations
npm run db:push        # Push schema directly (dev only)
npm run db:studio      # Drizzle Studio UI
npm run db:drop        # Drop migration (careful!)
```

After schema changes: `npm run db:generate && npm run db:migrate`

---

## Tech Stack

| Category      | Technology                                | Notes                                  |
| ------------- | ----------------------------------------- | -------------------------------------- |
| Framework     | Next.js 16 (App Router)                   | Experimental `useCache`, Turbopack     |
| React         | React 19                                  |                                        |
| Database      | PostgreSQL (Supabase) via `pg` Client     | NOT pool, NOT `postgres` package       |
| ORM           | Drizzle ORM (`drizzle-orm/node-postgres`) |                                        |
| Auth          | Clerk (dark theme, Svix webhooks)         | JWT claims carry `dbId`                |
| UI            | shadcn/ui (New York), Tailwind CSS v4     | `@shadcn` registry                     |
| Icons         | Solar Icons (`@solar-icons/react/ssr`)    | NOT Lucide (exception: RequiredLabelIcon) |
| Forms         | react-hook-form + Zod v4                  | `zodResolver`                          |
| Animation     | Motion (Framer Motion)                    |                                        |
| QR            | qr-code-styling                           | Rounded dots, `#fe7d5b`, transparent bg |
| Toasts        | sonner                                    | Global `<Toaster />` in root layout   |
| Date          | dayjs                                     |                                        |
| Delivery      | Shiprocket Hyperlocal API v1              | `apiv2.shiprocket.in`                  |
| Maps          | @react-google-maps/api                    | Address autocomplete                   |
| UUID          | uuid (v4)                                 | QR scan token generation               |

---

## Architecture

### Path alias: `@/*` → `./src/*`

### Key Directories

| Directory                    | Purpose                                                    |
| ---------------------------- | ---------------------------------------------------------- |
| `src/app/`                   | Next.js App Router (routes, layouts, API routes)           |
| `src/components/atoms/`      | Smallest reusable components (PageLayout, RequiredLabelIcon) |
| `src/components/molecules/`  | Composed components (NavBar, SettingsPane, SettingsSideBar) |
| `src/components/ui/`         | shadcn/ui components                                       |
| `src/data/env/`              | T3 Env validated env vars (server.ts, client.ts)           |
| `src/data/typeOverrides/`    | Global type augmentations (clerk.d.ts, general.d.ts)       |
| `src/drizzle/`               | DB client, schema files, migrations, schemaHelper          |
| `src/features/{feature}/`    | Feature modules (see below)                                |
| `src/hooks/`                 | Global hooks (useQrCode)                                   |
| `src/lib/`                   | dataCache.ts (cache tags), utils.ts (cn)                   |
| `src/permissions/`           | Stub — not yet implemented                                 |
| `src/services/`              | clerk.ts, shiprocket.ts                                    |

### Route Map

| Route                          | Purpose                                             |
| ------------------------------ | --------------------------------------------------- |
| `(auth)/signin`, `signup`      | Clerk catch-all auth pages                          |
| `(landing)/`                   | Landing page (redirects to /chats if signed in)     |
| `(landing)/found/qr/[qrCode]` | QR scan → creates token → redirects (no auth)      |
| `(landing)/found/token/[tokenId]` | Token verification, auth gate, start chat       |
| `api/webhooks/clerk`           | Clerk user sync (created/updated/deleted)           |
| `api/webhooks/shiprocket`      | Delivery status updates                             |
| `chats/`                       | Chat list (LeftNav in layout)                       |
| `chats/[chatId]`              | Chat panel + OrderDetails sidebar                   |
| `dashboard/qr`                | QR code management                                  |
| `dashboard/address`           | Address management                                  |
| `dashboard/payments`          | Not yet built                                       |
| `dashboard/support`           | Not yet built                                       |

### Feature Module Structure

Each feature in `src/features/{feature}/` follows:

```
actions/       # Server actions ("use server") — Zod validate, auth check, try-catch
db/cache.ts    # Cache tag helpers + revalidation function
db/{name}.ts   # CRUD operations with "use cache" for reads
schemas/       # Zod validation schemas
components/    # Feature-specific React components
hooks/         # Feature-specific hooks
types/         # TypeScript types
config/        # Config files (e.g., flowTemplates.ts)
```

| Feature        | Key Actions                                        | Notable Details                                    |
| -------------- | -------------------------------------------------- | -------------------------------------------------- |
| `address`      | add, update, delete, setDefault                    | Max 10/user, Google Maps, soft delete, lat/lng required |
| `billing`      | createBilling, calculateTax                        | 18% GST, platformFee=4, default reward=50          |
| `chatSessions` | createNewChatSession, selectOption                 | State machine via flowTemplates.ts (9 steps)       |
| `delivery`     | checkServiceability, confirmAndCreateOrder         | Shiprocket hyperlocal                              |
| `messages`     | — (read-only)                                      | System messages auto-inserted by actions/webhooks  |
| `qr`           | add, edit, delete                                  | Soft delete via isActive flag                      |
| `returns`      | — (created in chat flow, updated by webhooks)      | Indexed on shiprocketShipmentId                    |
| `scanTokens`   | generateScanToken, updateScanTokenUsage, getUserInfo | Captures scanner IP + device info                |
| `users`        | — (via Clerk webhook only)                         | dbId synced to Clerk publicMetadata                |

---

## Database

### Schema Helpers (`src/drizzle/schemaHelper.ts`)

Three shared columns: `id` (uuid, auto-generated), `createdAt` (timestamptz, defaultNow), `updatedAt` (timestamptz, auto-updates via `$onUpdate`)

### Tables (9 total, in `src/drizzle/schema/`)

| Table              | Soft Delete        | Key Details                                                      |
| ------------------ | ------------------ | ---------------------------------------------------------------- |
| `users`            | `deletedAt` ts     | `clerkUserId` unique; on delete: set to `"deleted"`, keep email  |
| `qrcodes`          | `isActive` bool    | FK→users (cascade)                                               |
| `tokens`           | None               | FK→qrcodes; stores `scannerIp`, `scannerDeviceInfo`             |
| `chatSessions`     | None               | `status` enum, `currentStep` enum; FKs→users (owner+founder), tokens |
| `messages`         | None               | `messageType` enum, `actionPayload` (jsonb)                     |
| `addresses`        | `deletedAt` ts     | `isDefault`, `latitude`/`longitude`, `placeId`                   |
| `billings`         | None               | `deliveryCharge`(30), `platformFee`(4), `tax`(0), `rewardAmount`(50) |
| `returns`          | None               | Links chatSession+billing+addresses; Shiprocket tracking fields  |
| `shiprocket_tokens`| None               | Cached API tokens, 10-day validity                               |

### Enums

| Enum                | Values                                                                                         |
| ------------------- | ---------------------------------------------------------------------------------------------- |
| `ChatSessionStatus` | `initiated`, `started`, `completed`                                                            |
| `ChatStep`          | `awaiting_owner_response`, `owner_rejected`, `awaiting_founder_address`, `awaiting_owner_address`, `initiate_delivery`, `confirming_delivery`, `return_initiated`, `return_completed`, `return_cancelled` |
| `MessageType`       | `system`, `user_action`                                                                        |
| `PaymentStatus`     | `paid`, `pending`, `failed`                                                                    |
| `PaymentMode`       | `card`, `upi`                                                                                  |
| `ReturnStatus`      | `pending`, `addresses_collected`, `delivery_initiated`, `in_transit`, `delivered`, `completed`, `cancelled` |

All tables barrel-exported from `src/drizzle/schema.ts`.

---

## Caching

### Cache Tags (`src/lib/dataCache.ts`)

`TagType` union: `"users" | "returns" | "qrs" | "addresses" | "tokens" | "chatSessions" | "messages" | "billings"`

| Constructor                    | Format                               | Purpose                    |
| ------------------------------ | ------------------------------------ | -------------------------- |
| `getGlobalTag(tag)`            | `global:{tag}`                       | All items of type          |
| `getIdTag(tag, id)`            | `id:{id}-{tag}`                      | Specific item              |
| `getUserTag(tag, uid)`         | `user:{uid}-{tag}`                   | All items for user         |
| `getOwnerTag(tag, id)`         | `owner:{id}-{tag}`                   | Chat sessions by owner     |
| `getFounderTag(tag, id)`       | `founder:{id}-{tag}`                 | Chat sessions by finder    |
| `getOwnerFounderTag(tag,o,f)`  | `owner:{o}-founder:{f}-{tag}`        | Combined lookup            |

Non-standard tags in feature caches: `chatSession:{id}-messages`, `chatSession:{id}-returns`

**Reads**: `"use cache"` as first line → `cacheTag()`. **Mutations**: revalidate global + id + user tags.

---

## Auth (Clerk)

- `getCurrentUser()` from `src/services/clerk.ts` → `{ clerkUserId, userId (DB uuid from JWT claims), user? (when allData:true), redirectToSignIn }`
- Clerk middleware on all routes (no custom public/protected splits)
- Webhook syncs users to DB → `syncClerkUserMetadata()` writes `dbId` into Clerk `publicMetadata`
- Type overrides in `src/data/typeOverrides/clerk.d.ts`: `CustomJwtSessionClaims { dbId }`, `UserPublicMetadata { dbId }`
- QR scanning needs no auth; token redemption page is the auth gate

---

## Chat State Machine (`src/features/chatSessions/config/flowTemplates.ts`)

| Step                       | Who Acts | Next Steps                                      | Flags                           |
| -------------------------- | -------- | ----------------------------------------------- | ------------------------------- |
| `awaiting_owner_response`  | Owner    | reject→`owner_rejected`, accept→`awaiting_founder_address` |                                 |
| `owner_rejected`           | —        | Terminal                                        |                                 |
| `awaiting_founder_address` | Finder   | cancel→`return_cancelled`, or select address    | `isAddressStep`, `createReturnRecord` |
| `awaiting_owner_address`   | Owner    | Select delivery address                         | `isAddressStep`                 |
| `initiate_delivery`        | Owner    | initiate→`confirming_delivery`                  |                                 |
| `confirming_delivery`      | Owner    | cancel→`initiate_delivery`                      |                                 |
| `return_initiated`         | Owner    | mark_received→`return_completed`, report issue  |                                 |
| `return_completed`         | —        | Terminal                                        |                                 |
| `return_cancelled`         | —        | Terminal                                        |                                 |

Helpers: `getSystemMessage`, `getOptionsForRole`, `isValidOption`, `getNextStep`, `getOptionByKey`, `isAddressStep`, `shouldCreateReturnRecord`, `getAddressSelectingRole`, `isChatTerminated`

---

## Shiprocket Webhook Status Mapping

| Shiprocket Status                                      | Internal ReturnStatus | Chat Step Update?    |
| ------------------------------------------------------ | --------------------- | -------------------- |
| `pickup_pending`, `pickup_scheduled`, `out_for_pickup`  | `delivery_initiated`  | No                   |
| `pickup_complete`, `in_transit`, `out_for_delivery`     | `in_transit`          | No                   |
| `delivered`                                            | `delivered`           | → `return_completed` |
| `rto`, `cancelled`, `lost`                             | `cancelled`           | → `return_cancelled` |

Webhook is idempotent; inserts system message on each update; lookup via indexed `shiprocketShipmentId`.

---

## Environment Variables

**Always import from `@/data/env/server` or `@/data/env/client`. Never use `process.env` directly.**

**Server**: `SUPABASE_DB_URL`, `CLERK_SECRET_KEY`, `CLERK_WEBHOOK_SECRET`, `SHIPROCKET_API_EMAIL` (opt), `SHIPROCKET_API_PASSWORD` (opt), `SHIPROCKET_WEBHOOK_SECRET` (opt)

**Client**: `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `NEXT_PUBLIC_CLERK_SIGN_UP_URL`, `NEXT_PUBLIC_CLERK_SIGN_IN_URL`, `NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL`, `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`

---

## Styling

- **Dark theme**: background `#151515`, primary `#fe7d5b` (coral/orange), primary-muted `#984b36`
- **Font**: Poppins (all weights) via `--font-poppins`
- **Custom `@utility` classes**: `mainRadialGradient`, `sectionRadialGradient`, `backRadialGradient`, `textInnerShadow`, `avatarShadowOwnedChat`/`FoundChat`, `gradientBorder`, `sectionBorder`, `leftNavBorder`, `signalPulseBorder1/2/3`
- **Custom button variants**: `greenMuted`, `primaryMuted`, `outlineMuted`; extra sizes: `icon-sm`, `icon-lg`
- **Google Maps** `.pac-container` has custom dark styling with `z-index: 9999`
- **NavBar**: hides on `/`, `/signin`, `/signup`, `/found/token` when scroll < 200px; Motion `layoutId="logo"` transitions

---

## Config

- **next.config.ts**: `experimental: { useCache: true }`, images whitelist: `img.clerk.com`
- **tsconfig**: `strict: true`, `noUncheckedIndexedAccess: true`, `moduleResolution: "bundler"`, path alias `@/*` → `./src/*`
- **drizzle.config.ts**: output `./src/drizzle/migrations`, dialect `postgresql`, strict + verbose

---

## Key Conventions

- **Icons**: Solar Icons (`@solar-icons/react/ssr`), NOT Lucide (sole exception: `RequiredLabelIcon`)
- **Server actions**: `"use server"` → Zod validate → `getCurrentUser()` → try-catch → return `{ success, data }` or `{ error, message }`
- **DB operations**: Always null-check after `.returning()` calls
- **Cache reads**: `"use cache"` MUST be first line, then `cacheTag()`
- **Cache mutations**: Revalidate global + id + user tags
- **New shadcn components**: `npx shadcn@latest add @shadcn/{name}`
- **New schema**: Create table file → export from `schema.ts` barrel → add to `TagType` → run migrations
- **Env vars**: Always via T3 Env objects, never `process.env`
- **Forms**: react-hook-form + `zodResolver(Schema)` + shadcn Form components
- **Drizzle types**: `Table.$inferInsert` for creates, `Table.$inferSelect` for reads
- **GenericPageProps**: Use `GenericPageProps<T>` from `@/data/typeOverrides/general.d.ts` for page props

---

## Gotchas

1. `"use cache"` and `"use server"` must be the **first line** of the function/file
2. `pg` is the DB client — `postgres` package is installed but unused
3. `next-themes` is installed but not wired into the layout
4. Chat layout/page define some `"use cache"` functions inline (not in feature DB modules)
5. `getCurrentUser()` inside `"use cache"` functions works — Next.js handles per-user cache identity
6. Shiprocket pickup location is hardcoded as `"DefaultOfficeAddressForRTO"` — actual movement via lat/lng
7. `permissions/general.ts` is a stub
8. Address max: 10 per user; setting default auto-unsets previous; map center: India `{ lat: 20.5937, lng: 78.9629 }`
9. Billing: 18% GST, platformFee=4, total = deliveryCharge + rewardAmount + platformFee + tax
