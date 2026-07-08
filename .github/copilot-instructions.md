# FoundIt - Comprehensive Project Context for AI Agents

> **Purpose**: This document provides AI coding agents with complete context about the FoundIt project architecture, patterns, conventions, and best practices to generate accurate, consistent code.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Tech Stack & Dependencies](#2-tech-stack--dependencies)
3. [Project Structure](#3-project-structure)
4. [Database Architecture](#4-database-architecture)
5. [Feature-Based Architecture](#5-feature-based-architecture)
6. [Caching Strategy](#6-caching-strategy)
7. [Server Actions Pattern](#7-server-actions-pattern)
8. [Authentication (Clerk)](#8-authentication-clerk)
9. [Component Patterns](#9-component-patterns)
10. [Form Handling](#10-form-handling)
11. [Styling & CSS](#11-styling--css)
12. [State Machine Pattern (Chat Flow)](#12-state-machine-pattern-chat-flow)
13. [Environment Variables](#13-environment-variables)
14. [API Routes](#14-api-routes)
15. [Error Handling](#15-error-handling)
16. [Type Definitions](#16-type-definitions)
17. [Common Commands](#17-common-commands)
18. [Code Generation Templates](#18-code-generation-templates)
19. [Critical Rules & Gotchas](#19-critical-rules--gotchas)

---

## 1. Project Overview

**FoundIt** is a QR code-based lost & found system built with Next.js 15. Users generate unique QR codes for their valuable items. When someone finds a lost item and scans the QR code, they can initiate a secure, option-based chat conversation with the owner to coordinate the return.

### Core User Flows

```
1. OWNER FLOW:
	 Sign Up → Add Address → Generate QR Code → Print/Attach to Items

2. FINDER FLOW:
	 Scan QR Code → Create Token → Start Chat Session → Select Options → Coordinate Return

3. RETURN FLOW:
	 Owner Accepts Chat → Finder Selects Pickup Address → Owner Selects Delivery Address → Initiate Delivery → Mark Complete
```

---

## 2. Tech Stack & Dependencies

### Core Technologies

| Category          | Technology                 | Version              |
| ----------------- | -------------------------- | -------------------- |
| **Framework**     | Next.js (App Router)       | 16.x                 |
| **React**         | React                      | 19.x                 |
| **Database**      | PostgreSQL (Supabase)      | -                    |
| **ORM**           | Drizzle ORM                | 0.44.x               |
| **Auth**          | Clerk                      | Latest               |
| **UI Library**    | shadcn/ui (New York style) | Latest               |
| **CSS**           | Tailwind CSS               | v4                   |
| **Icons**         | Solar Icons                | `@solar-icons/react` |
| **Forms**         | react-hook-form + zod      | Latest               |
| **Validation**    | Zod                        | v4                   |
| **Animation**     | Motion (Framer Motion)     | Latest               |
| **QR Generation** | qr-code-styling            | Latest               |
| **Webhooks**      | Svix                       | Latest               |
| **Date**          | dayjs                      | Latest               |
| **Delivery**      | Shiprocket Hyperlocal API  | v1                   |

### NPM Scripts

```bash
npm run dev           # Start dev server with Turbopack
npm run build         # Production build with Turbopack
npm run lint          # ESLint check
npm run db:generate   # Generate Drizzle migrations after schema changes
npm run db:migrate    # Apply Drizzle migrations
npm run db:push       # Push schema directly (development only)
npm run db:studio     # Open Drizzle Studio UI
```

---

## 3. Project Structure

```
src/
├── app/                          # Next.js App Router
│   ├── globals.css              # Global styles + Tailwind + custom utilities
│   ├── layout.tsx               # Root layout with providers
│   ├── (auth)/                  # Auth routes (Clerk catch-all)
│   │   ├── signin/[[...signin]]/
│   │   └── signup/[[...signup]]/
│   ├── (landing)/               # Public routes
│   │   ├── page.tsx            # Landing page
│   │   └── found/              # Scanning flows
│   │       ├── qr/[qrCode]/    # QR scan entry
│   │       └── token/[tokenId]/ # Token verification
│   ├── api/
│   │   └── webhooks/clerk/     # Clerk webhook handler
│   ├── chats/                   # Chat interface
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   └── [chatId]/page.tsx
│   └── dashboard/               # Protected dashboard
│       ├── layout.tsx
│       ├── page.tsx
│       ├── address/page.tsx
│       └── qr/page.tsx
│
├── components/
│   ├── atoms/                   # Smallest reusable components
│   │   ├── PageLayout.tsx      # Consistent max-width container
│   │   └── RequiredLabelIcon.tsx
│   ├── molecules/               # Composed components
│   │   ├── NavBar.tsx
│   │   ├── SettingsPane.tsx
│   │   └── SettingsSideBar.tsx
│   ├── ui/                      # shadcn/ui components
│   │   ├── button.tsx
│   │   ├── dialog.tsx
│   │   ├── form.tsx
│   │   ├── input.tsx
│   │   ├── label.tsx
│   │   ├── Modal.tsx           # Custom modal wrapper
│   │   ├── sonner.tsx          # Toast notifications
│   │   └── switch.tsx
│   └── wrappers/                # Provider wrappers
│       └── SolarWrapper.tsx
│
├── data/
│   ├── env/
│   │   ├── server.ts           # Server-only env vars (T3 Env)
│   │   └── client.ts           # Client env vars (T3 Env)
│   └── typeOverrides/
│       ├── clerk.d.ts          # Clerk type extensions
│       └── general.d.ts        # Global type augmentations
│
├── drizzle/
│   ├── db.ts                   # Database client
│   ├── schema.ts               # Schema barrel export
│   ├── schemaHelper.ts         # Reusable column helpers
│   ├── migrations/             # SQL migration files
│   └── schema/                 # Individual table schemas
│       ├── Addresses.ts
│       ├── Billings.ts
│       ├── ChatSessions.ts
│       ├── Messages.ts
│       ├── QRcodes.ts
│       ├── Returns.ts
│       ├── Tokens.ts
│       └── Users.ts
│
├── features/                    # Feature-based modules
│   ├── address/
│   ├── chatSessions/
│   ├── messages/
│   ├── messageOptions/
│   ├── qr/
│   ├── scanTokens/
│   └── users/
│
├── hooks/                       # Global custom hooks
│   └── useQrCode.ts
│
├── lib/
│   ├── dataCache.ts            # Cache tag helpers
│   └── utils.ts                # Utility functions (cn, etc.)
│
├── permissions/
│   └── general.ts              # Permission checks
│
├── services/
│   └── clerk.ts                # Clerk utilities & user fetching
│
└── middleware.ts               # Clerk middleware
```

---

## 4. Database Architecture

### Schema Helpers (`src/drizzle/schemaHelper.ts`)

**Always use these for consistency:**

```typescript
import { timestamp, uuid } from "drizzle-orm/pg-core";

// Primary key - UUID auto-generated
export const id = uuid().primaryKey().defaultRandom();

// Created timestamp - auto-set on insert
export const createdAt = timestamp({ withTimezone: true })
	.notNull()
	.defaultNow();

// Updated timestamp - auto-updates on change
export const updatedAt = timestamp({ withTimezone: true })
	.notNull()
	.defaultNow()
	.$onUpdate(() => new Date());
```

### Database Client (`src/drizzle/db.ts`)

```typescript
import { drizzle } from "drizzle-orm/node-postgres";
import { Client } from "pg";
import * as schema from "./schema";
import { env } from "@/data/env/server";

const client = new Client({ connectionString: env.SUPABASE_DB_URL! });
client.connect();

export const db = drizzle({ schema, client });
```

### Table Definitions

Each table lives in `src/drizzle/schema/{TableName}.ts` and exports:

1. The table definition
2. Relations definition
3. Type exports (optional enums)

#### Example: UserTable

```typescript
import { pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createdAt, id, updatedAt } from "../schemaHelper";
import { QRCodeTable } from "./QRcodes";
import { AddressTable } from "./Addresses";

export const UserTable = pgTable("users", {
	id,
	username: text().notNull(),
	clerkUserId: text().notNull().unique(),
	imageUrl: text(),
	email: text().notNull(),
	phoneNo: text(),
	deletedAt: timestamp({ withTimezone: true }), // Soft delete
	createdAt,
	updatedAt,
});

export const UserRelationShips = relations(UserTable, ({ many }) => ({
	qrCodes: many(QRCodeTable),
	addresses: many(AddressTable),
}));
```

#### Example: QRCodeTable with Relations

```typescript
import { pgTable, text, uuid, boolean } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createdAt, id, updatedAt } from "../schemaHelper";
import { UserTable } from "./Users";
import { TokenTable } from "./Tokens";

export const QRCodeTable = pgTable("qrcodes", {
	id,
	userId: uuid().references(() => UserTable.id, { onDelete: "cascade" }),
	qrCode: text().notNull(),
	qrName: text().notNull(),
	isActive: boolean().default(true), // Soft delete via flag
	createdAt,
	updatedAt,
});

export const QRCodeRelationShips = relations(QRCodeTable, ({ one, many }) => ({
	user: one(UserTable, {
		fields: [QRCodeTable.userId],
		references: [UserTable.id],
	}),
	tokens: many(TokenTable),
}));
```

#### Example: ChatSessionTable with Enums

```typescript
import { pgEnum, pgTable, timestamp, uuid } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createdAt, id, updatedAt } from "../schemaHelper";

// Define enums
export const ChatSteps = [
	"awaiting_owner_response",
	"owner_rejected",
	"awaiting_founder_address",
	"awaiting_owner_address",
	"initiate_delivery",
	"return_initiated",
	"return_completed",
	"return_cancelled",
] as const;

export type ChatStep = (typeof ChatSteps)[number];
export const chatStepEnum = pgEnum("chat_step", ChatSteps);

export const ChatSessionStatuses = [
	"initiated",
	"active",
	"completed",
	"cancelled",
] as const;
export type ChatSessionStatus = (typeof ChatSessionStatuses)[number];
export const chatSessionStatusEnum = pgEnum(
	"chat_session_status",
	ChatSessionStatuses
);

export const ChatSessionTable = pgTable("chatSessions", {
	id,
	createdAt,
	updatedAt,
	ownerId: uuid().references(() => UserTable.id, { onDelete: "cascade" }),
	founderId: uuid().references(() => UserTable.id, { onDelete: "cascade" }),
	tokenId: uuid().references(() => TokenTable.id, { onDelete: "cascade" }),
	status: chatSessionStatusEnum().default("initiated").notNull(),
	currentStep: chatStepEnum().default("awaiting_owner_response").notNull(),
	startedAt: timestamp({ withTimezone: true }),
	completedAt: timestamp({ withTimezone: true }),
});
```

#### Example: MessageTable with JSONB

```typescript
import {
	boolean,
	jsonb,
	pgEnum,
	pgTable,
	text,
	uuid,
} from "drizzle-orm/pg-core";
import { createdAt, id, updatedAt } from "../schemaHelper";

export const MessageTypes = ["system", "user_action"] as const;
export type MessageType = (typeof MessageTypes)[number];
export const messageTypeEnum = pgEnum("message_type", MessageTypes);

export const MessageTable = pgTable("messages", {
	id,
	createdAt,
	updatedAt,
	chatSessionId: uuid().references(() => ChatSessionTable.id, {
		onDelete: "cascade",
	}),
	senderId: uuid().references(() => UserTable.id, { onDelete: "cascade" }),
	messageText: text().notNull(),
	isRead: boolean().default(false).notNull(),
	messageType: messageTypeEnum().default("system").notNull(),
	actionType: text(), // e.g., "accept_chat", "select_address"
	actionPayload: jsonb(), // { addressId: "uuid" }
});
```

### Schema Barrel Export (`src/drizzle/schema.ts`)

```typescript
export * from "./schema/Users";
export * from "./schema/QRcodes";
export * from "./schema/Tokens";
export * from "./schema/Addresses";
export * from "./schema/ChatSessions";
export * from "./schema/Messages";
export * from "./schema/Returns";
export * from "./schema/Billings";
```

### Soft Delete Patterns

| Table     | Strategy     | Field                  |
| --------- | ------------ | ---------------------- |
| Users     | Timestamp    | `deletedAt: timestamp` |
| Addresses | Timestamp    | `deletedAt: timestamp` |
| QR Codes  | Boolean flag | `isActive: boolean`    |

---

## 5. Feature-Based Architecture

Each feature follows a consistent directory structure:

```
src/features/{feature}/
├── actions/              # Server actions ("use server")
│   └── {action}.ts
├── components/           # Feature-specific React components
│   └── {Component}.tsx
├── config/               # Configuration files (if needed)
│   └── flowTemplates.ts
├── db/
│   ├── cache.ts          # Cache tag helpers & revalidation
│   └── {feature}.ts      # CRUD operations
├── hooks/                # Custom React hooks
│   └── use{Hook}.ts
├── schemas/              # Zod validation schemas
│   └── {schema}.ts
└── types/                # TypeScript type definitions
		└── {type}.ts
```

### Feature: QR Codes Example

#### `src/features/qr/db/cache.ts`

```typescript
import { getGlobalTag, getIdTag, getUserTag } from "@/lib/dataCache";
import { revalidateTag } from "next/cache";

export const getQrGlobalTag = () => getGlobalTag("qrs");
export const getQrIdTag = (id: string) => getIdTag("qrs", id);
export const getQrUserTag = (userId: string) => getUserTag("qrs", userId);

export const revalidateQrCache = (id: string, userId: string) => {
	revalidateTag(getQrGlobalTag());
	revalidateTag(getQrIdTag(id));
	revalidateTag(getQrUserTag(userId));
};
```

#### `src/features/qr/db/qr.ts`

```typescript
import { db } from "@/drizzle/db";
import { QRCodeTable } from "@/drizzle/schema";
import { and, desc, eq } from "drizzle-orm";
import { revalidateQrCache, getQrUserTag } from "./cache";
import { cacheTag } from "next/cache";

// READ with caching
export const getQRCodes = async (userId: string) => {
	"use cache";
	cacheTag(getQrUserTag(userId));

	return db.query.QRCodeTable.findMany({
		where: and(eq(QRCodeTable.userId, userId), eq(QRCodeTable.isActive, true)),
		orderBy: desc(QRCodeTable.createdAt),
	});
};

// INSERT
export const insertQr = async (data: typeof QRCodeTable.$inferInsert) => {
	const [newQr] = await db.insert(QRCodeTable).values(data).returning();
	if (newQr == null) throw new Error("Failed to insert qr");
	revalidateQrCache(newQr.id, newQr.userId!);
	return newQr;
};

// UPDATE
export const updateQr = async (
	data: Partial<typeof QRCodeTable.$inferInsert> & { id: string }
) => {
	const [updatedQr] = await db
		.update(QRCodeTable)
		.set(data)
		.where(
			and(eq(QRCodeTable.userId, data.userId!), eq(QRCodeTable.id, data.id))
		)
		.returning();
	if (updatedQr == null) throw new Error("Failed to update qr");
	revalidateQrCache(updatedQr.id, updatedQr.userId!);
	return updatedQr;
};

// SOFT DELETE
export const deleteQr = async ({
	id,
	userId,
}: {
	id: string;
	userId: string;
}) => {
	const [deletedQr] = await db
		.update(QRCodeTable)
		.set({ isActive: false })
		.where(and(eq(QRCodeTable.userId, userId), eq(QRCodeTable.id, id)))
		.returning();
	if (deletedQr == null) throw new Error("Failed to delete qr");
	revalidateQrCache(deletedQr.id, deletedQr.userId!);
	return deletedQr;
};
```

#### `src/features/qr/schemas/qr.ts`

```typescript
import { z } from "zod";

export const QrSchema = z.object({
	qrName: z.string().min(1, "Name is required").max(20, "Name is too long"),
	isActive: z.boolean().nullable(),
});

export type QrFormData = z.infer<typeof QrSchema>;
```

#### `src/features/qr/actions/qr.ts`

```typescript
"use server";

import { getCurrentUser } from "@/services/clerk";
import { QrSchema } from "../schemas/qr";
import { insertQr, updateQr, deleteQr } from "../db/qr";
import type { z } from "zod";

export const addQrCode = async (
	unsafeData: z.infer<typeof QrSchema>,
	qrCode: string
) => {
	const data = QrSchema.parse(unsafeData);
	const userData = await getCurrentUser();

	if (userData.userId == null) {
		return userData.redirectToSignIn();
	}

	try {
		const generatedQRCode = await insertQr({
			userId: userData.userId,
			qrCode: qrCode,
			qrName: data.qrName,
			isActive: data.isActive ?? true,
		});
		return generatedQRCode;
	} catch (e) {
		return { error: true, message: "Failed to add QR Code", log: e };
	}
};

export const editQrCode = async (
	id: string,
	unsafeData: z.infer<typeof QrSchema>
) => {
	const data = QrSchema.parse(unsafeData);
	const userData = await getCurrentUser();

	if (userData.userId == null) {
		return userData.redirectToSignIn();
	}

	try {
		const updatedQRCode = await updateQr({
			id,
			userId: userData.userId,
			qrName: data.qrName,
			isActive: data.isActive ?? true,
		});
		return updatedQRCode;
	} catch (e) {
		return { error: true, message: "Failed to update QR Code", log: e };
	}
};

export const deleteQrCode = async (id: string) => {
	const userData = await getCurrentUser();

	if (userData.userId == null) {
		return userData.redirectToSignIn();
	}

	try {
		await deleteQr({ id, userId: userData.userId });
		return { success: true };
	} catch (e) {
		return { error: true, message: "Failed to delete QR Code", log: e };
	}
};
```

---

## 6. Caching Strategy

### Cache Tag Helpers (`src/lib/dataCache.ts`)

```typescript
export type TagType =
	| "users"
	| "returns"
	| "qrs"
	| "addresses"
	| "tokens"
	| "chatSessions"
	| "messages";

// Global tag - invalidates all items of a type
export const getGlobalTag = (tag: TagType) => `global:${tag}` as const;

// ID tag - invalidates specific item
export const getIdTag = (tag: TagType, id: string) =>
	`id:${id}-${tag}` as const;

// User tag - invalidates all items for a user
export const getUserTag = (tag: TagType, userId: string) =>
	`user:${userId}-${tag}` as const;

// Owner tag (for chat sessions)
export const getOwnerTag = (tag: TagType, ownerId: string) =>
	`owner:${ownerId}-${tag}` as const;

// Founder tag (for chat sessions)
export const getFounderTag = (tag: TagType, founderId: string) =>
	`founder:${founderId}-${tag}` as const;
```

### Usage Pattern

```typescript
// In query function (READ)
export const getUserAddresses = async (userId: string) => {
	"use cache"; // MUST be first line
	cacheTag(getUserTag("addresses", userId));

	return db.query.AddressTable.findMany({
		where: and(eq(AddressTable.userId, userId), isNull(AddressTable.deletedAt)),
	});
};

// In mutation function (CREATE/UPDATE/DELETE)
export const addAddress = async (data: AddressInsert) => {
	const [address] = await db.insert(AddressTable).values(data).returning();
	if (!address) throw new Error("Failed to insert address");

	// Revalidate all relevant cache tags
	revalidateTag(getGlobalTag("addresses"));
	revalidateTag(getIdTag("addresses", address.id));
	revalidateTag(getUserTag("addresses", address.userId!));

	return address;
};
```

---

## 7. Server Actions Pattern

### Standard Template

```typescript
"use server";

import { getCurrentUser } from "@/services/clerk";
import { SomeSchema } from "../schemas/someSchema";
import { insertSome, updateSome } from "../db/some";
import type { z } from "zod";

export const createSomething = async (
	unsafeData: z.infer<typeof SomeSchema>
) => {
	// 1. Validate input with Zod
	const data = SomeSchema.parse(unsafeData);

	// 2. Get and verify current user
	const userData = await getCurrentUser();
	if (userData.userId == null) {
		return userData.redirectToSignIn();
	}

	// 3. Execute operation with try-catch
	try {
		const result = await insertSome({
			userId: userData.userId,
			...data,
		});
		return { success: true, data: result };
	} catch (e) {
		const errorMessage = e instanceof Error ? e.message : "Operation failed";
		return { success: false, error: true, message: errorMessage };
	}
};
```

### Return Types

```typescript
// Success response
{ success: true, data: ResultType }

// Error response
{ success: false, error: true, message: string }

// Redirect (from Clerk)
userData.redirectToSignIn()
```

---

## 8. Authentication (Clerk)

### Middleware (`src/middleware.ts`)

```typescript
import { clerkMiddleware } from "@clerk/nextjs/server";

export default clerkMiddleware();

export const config = {
	matcher: [
		"/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
		"/(api|trpc)(.*)",
	],
};
```

### Clerk Service (`src/services/clerk.ts`)

```typescript
import { auth, clerkClient } from "@clerk/nextjs/server";
import { db } from "@/drizzle/db";
import { UserTable } from "@/drizzle/schema";
import { eq } from "drizzle-orm";
import { cacheTag } from "next/cache";
import { getUserIdTag } from "@/features/users/db/cache";

export const getCurrentUser = async (options?: { allData?: boolean }) => {
	const { userId, sessionClaims, redirectToSignIn } = await auth();

	return {
		clerkUserId: userId,
		userId: sessionClaims?.dbId, // DB user ID from session
		user:
			options?.allData && sessionClaims?.dbId != null
				? await getUser(sessionClaims.dbId)
				: undefined,
		redirectToSignIn,
	};
};

export const getUser = async (id: string) => {
	"use cache";
	cacheTag(getUserIdTag(id));
	return db.query.UserTable.findFirst({
		where: eq(UserTable.id, id),
	});
};

export const syncClerkUserMetadata = async (user: {
	clerkUserId: string;
	id: string;
}) => {
	const client = await clerkClient();
	return client.users.updateUserMetadata(user.clerkUserId, {
		publicMetadata: { dbId: user.id },
	});
};
```

### Type Overrides (`src/data/typeOverrides/clerk.d.ts`)

```typescript
declare global {
	interface CustomJwtSessionClaims {
		dbId?: string;
	}
	interface UserPublicMetadata {
		dbId?: string;
	}
}

export {};
```

### Webhook Handler (`src/app/api/webhooks/clerk/route.ts`)

```typescript
import { Webhook } from "svix";
import { headers } from "next/headers";
import { WebhookEvent } from "@clerk/nextjs/server";
import { env } from "@/data/env/server";
import { insertUser, deleteUser } from "@/features/users/db/users";
import { syncClerkUserMetadata } from "@/services/clerk";

export async function POST(req: Request) {
	const headerPayload = await headers();
	const svix_id = headerPayload.get("svix-id");
	const svix_timestamp = headerPayload.get("svix-timestamp");
	const svix_signature = headerPayload.get("svix-signature");

	if (!svix_id || !svix_timestamp || !svix_signature) {
		return new Response("Missing Svix headers", { status: 400 });
	}

	const body = await req.text();
	const wh = new Webhook(env.CLERK_WEBHOOK_SECRET);

	let event: WebhookEvent;
	try {
		event = wh.verify(body, {
			"svix-id": svix_id,
			"svix-timestamp": svix_timestamp,
			"svix-signature": svix_signature,
		}) as WebhookEvent;
	} catch (err) {
		return new Response("Invalid signature", { status: 400 });
	}

	switch (event.type) {
		case "user.created":
		case "user.updated": {
			const { id, email_addresses, username, image_url, phone_numbers } =
				event.data;
			const user = await insertUser({
				clerkUserId: id,
				email: email_addresses[0]?.email_address ?? "",
				username:
					username ??
					email_addresses[0]?.email_address?.split("@")[0] ??
					"User",
				imageUrl: image_url,
				phoneNo: phone_numbers?.[0]?.phone_number,
			});
			await syncClerkUserMetadata({ clerkUserId: id, id: user.id });
			break;
		}
		case "user.deleted": {
			if (event.data.id) {
				await deleteUser({ clerkUserId: event.data.id });
			}
			break;
		}
	}

	return new Response("", { status: 200 });
}
```

---

## 9. Component Patterns

### Page Layout (`src/components/atoms/PageLayout.tsx`)

```tsx
import { cn } from "@/lib/utils";

interface PageLayoutProps {
	children: React.ReactNode;
	className?: string;
}

const PageLayout = ({ children, className }: PageLayoutProps) => {
	return (
		<div
			className={cn(
				"min-w-[90%] lg:min-w-[80%] 2xl:min-w-[86rem] max-w-[86rem] min-h-full flex flex-col",
				className
			)}
		>
			{children}
		</div>
	);
};

export default PageLayout;
```

### Modal Component (`src/components/ui/Modal.tsx`)

```tsx
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "./dialog";
import { Button } from "./button";

interface ModalProps {
	trigger?: React.ReactNode;
	title?: string;
	description?: string;
	children?: React.ReactNode;
	isOpen?: boolean;
	onOpenChange?: (open: boolean) => void;
	withoutFooter?: boolean;
}

const Modal = ({
	trigger,
	title,
	description,
	children,
	isOpen,
	onOpenChange,
	withoutFooter = false,
}: ModalProps) => {
	return (
		<Dialog modal open={isOpen} onOpenChange={onOpenChange}>
			{trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
			<DialogContent className='border-1 border-muted/50'>
				<DialogHeader>
					<DialogTitle>{title}</DialogTitle>
					{description && <DialogDescription>{description}</DialogDescription>}
				</DialogHeader>
				{children}
				{!withoutFooter && (
					<DialogFooter>
						<DialogClose asChild>
							<Button variant='outline'>Cancel</Button>
						</DialogClose>
					</DialogFooter>
				)}
			</DialogContent>
		</Dialog>
	);
};

export default Modal;
```

### Client Component with Transition

```tsx
"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { someAction } from "../actions/some";

interface SomeButtonProps {
	id: string;
}

export function SomeButton({ id }: SomeButtonProps) {
	const [isPending, startTransition] = useTransition();
	const router = useRouter();

	const handleClick = () => {
		startTransition(async () => {
			const result = await someAction(id);

			if (result.success) {
				toast.success("Operation successful!");
				router.refresh();
			} else {
				toast.error(result.message || "Operation failed");
			}
		});
	};

	return (
		<Button onClick={handleClick} disabled={isPending}>
			{isPending ? "Processing..." : "Do Something"}
		</Button>
	);
}
```

---

## 10. Form Handling

### Complete Form Component Pattern

```tsx
"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import type { z } from "zod";

import {
	Form,
	FormControl,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { RequiredLabelIcon } from "@/components/atoms/RequiredLabelIcon";

import { QrSchema, type QrFormData } from "../schemas/qr";
import { addQrCode, editQrCode } from "../actions/qr";

interface QrFormProps {
	qrInfo?: {
		id: string;
		qrName: string;
		isActive: boolean | null;
	};
	onSuccess?: () => void;
}

const QrForm = ({ qrInfo, onSuccess }: QrFormProps) => {
	const form = useForm<QrFormData>({
		resolver: zodResolver(QrSchema),
		defaultValues: qrInfo ?? {
			qrName: "",
			isActive: true,
		},
	});

	async function onSubmit(data: QrFormData) {
		if (qrInfo) {
			// Edit mode
			const result = await editQrCode(qrInfo.id, data);
			if (result && !("error" in result)) {
				toast.success("QR Code updated successfully");
				onSuccess?.();
			} else {
				toast.error(result?.message || "Failed to update");
			}
		} else {
			// Create mode
			const qrCode = generateQRCode(); // Your QR generation logic
			const result = await addQrCode(data, qrCode);
			if (result && !("error" in result)) {
				toast.success("QR Code created successfully");
				onSuccess?.();
			} else {
				toast.error(result?.message || "Failed to create");
			}
		}
	}

	return (
		<Form {...form}>
			<form onSubmit={form.handleSubmit(onSubmit)} className='space-y-6'>
				<FormField
					control={form.control}
					name='qrName'
					render={({ field }) => (
						<FormItem>
							<FormLabel>
								<RequiredLabelIcon />
								Name
							</FormLabel>
							<FormControl>
								<Input placeholder='My Keys' {...field} />
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>

				<FormField
					control={form.control}
					name='isActive'
					render={({ field }) => (
						<FormItem className='flex items-center gap-3'>
							<FormLabel>Active</FormLabel>
							<FormControl>
								<Switch
									checked={field.value ?? true}
									onCheckedChange={field.onChange}
								/>
							</FormControl>
						</FormItem>
					)}
				/>

				<Button
					type='submit'
					disabled={form.formState.isSubmitting}
					className='w-full'
				>
					{form.formState.isSubmitting
						? "Saving..."
						: qrInfo
						? "Update"
						: "Create"}
				</Button>
			</form>
		</Form>
	);
};

export default QrForm;
```

---

## 11. Styling & CSS

### Root Layout (`src/app/layout.tsx`)

```tsx
import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { dark } from "@clerk/themes";
import { Toaster } from "@/components/ui/sonner";
import NavBar from "@/components/molecules/NavBar";
import "./globals.css";

const poppins = Poppins({
	subsets: ["latin"],
	weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"],
	variable: "--font-poppins",
});

export const metadata: Metadata = {
	title: "FoundIt",
	description: "QR code-based lost & found system",
};

export default async function RootLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	return (
		<ClerkProvider appearance={{ baseTheme: dark }}>
			<html lang='en'>
				<body className={`${poppins.variable} antialiased`}>
					<div className='fixed top-0 left-0 -z-50 backRadialGradient h-screen w-screen' />
					<NavBar />
					<main className='min-h-screen h-screen py-4 pt-28 flex justify-center'>
						{children}
					</main>
					<Toaster />
				</body>
			</html>
		</ClerkProvider>
	);
}
```

### Custom Tailwind Utilities (`src/app/globals.css`)

```css
@import "tailwindcss";
@import "tw-animate-css";

/* Custom utility classes */
@utility mainRadialGradient {
	@apply bg-radial-[circle_at_50%_50%] from-primary/15 from-0% to-primary-muted/10 to-100%;
}

@utility backRadialGradient {
	@apply bg-radial-[circle_at_50%_15%] from-background from-0% to-black to-50%;
}

@utility gradientBorder {
	@apply relative z-0 overflow-visible 
		before:content-[''] before:absolute before:inset-0 before:p-[1px] 
		before:bg-linear-[135deg] before:from-primary before:to-primary/0 
		before:rounded-[inherit] before:pointer-events-none before:-z-1;
	&::before {
		mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
		mask-composite: exclude;
	}
}
```

### Button Variants

Custom variants added to `src/components/ui/button.tsx`:

```typescript
const buttonVariants = cva("...", {
	variants: {
		variant: {
			default:
				"bg-primary text-primary-foreground shadow-xs hover:bg-primary/90",
			destructive:
				"bg-destructive text-white shadow-xs hover:bg-destructive/90",
			outline:
				"border bg-background shadow-xs hover:bg-accent hover:text-accent-foreground",
			secondary:
				"bg-secondary text-secondary-foreground shadow-xs hover:bg-secondary/80",
			ghost: "hover:bg-accent hover:text-accent-foreground",
			link: "text-primary underline-offset-4 hover:underline",
			// Custom variants
			greenMuted: "text-chart-2 bg-chart-2/30 hover:bg-chart-2/40",
			primaryMuted: "text-primary bg-primary/30 hover:bg-primary/40",
			outlineMuted:
				"border border-muted-foreground/80 hover:border-muted-foreground hover:bg-muted/10",
		},
		size: {
			default: "h-9 px-4 py-2",
			sm: "h-8 rounded-md px-3 text-xs",
			lg: "h-10 rounded-md px-6",
			icon: "size-9",
		},
	},
	defaultVariants: {
		variant: "default",
		size: "default",
	},
});
```

---

## 12. State Machine Pattern (Chat Flow)

### Flow Configuration (`src/features/chatSessions/config/flowTemplates.ts`)

```typescript
import type { ChatStep } from "@/drizzle/schema/ChatSessions";

export type OptionVariant = "primary" | "secondary" | "danger" | "outline";
export type TargetRole = "owner" | "founder";

export interface FlowOption {
	key: string;
	label: string;
	variant: OptionVariant;
	targetRole: TargetRole;
	nextStep: ChatStep;
	requiresPayload?: "address" | "none";
}

export interface StepConfig {
	systemMessage: string;
	options: FlowOption[];
	createReturnRecord?: boolean;
	isAddressStep?: boolean;
}

export const FLOW_CONFIG: Record<ChatStep, StepConfig> = {
	awaiting_owner_response: {
		systemMessage: "Hey there, I have found this item...",
		options: [
			{
				key: "reject_item",
				label: "Thanks, I don't need it anymore",
				variant: "outline",
				targetRole: "owner",
				nextStep: "owner_rejected",
			},
			{
				key: "accept_chat",
				label: "Thanks, I am initiating a delivery request",
				variant: "primary",
				targetRole: "owner",
				nextStep: "awaiting_founder_address",
			},
		],
	},
	// ... other steps
};

// Helper functions
export function getOptionsForRole(
	step: ChatStep,
	role: TargetRole
): FlowOption[] {
	return FLOW_CONFIG[step].options.filter((opt) => opt.targetRole === role);
}

export function getSystemMessage(
	step: ChatStep,
	replacements?: Record<string, string>
): string {
	let message = FLOW_CONFIG[step].systemMessage;
	if (replacements) {
		Object.entries(replacements).forEach(([key, value]) => {
			message = message.replace(new RegExp(`{{${key}}}`, "g"), value);
		});
	}
	return message;
}
```

### ChatOptions Component

```tsx
"use client";

import { Button } from "@/components/ui/button";
import { selectChatOption } from "../actions/selectOption";
import { getOptionsForRole, type TargetRole } from "../config/flowTemplates";
import type { ChatStep } from "@/drizzle/schema/ChatSessions";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

interface ChatOptionsProps {
	chatSessionId: string;
	currentStep: ChatStep;
	userRole: TargetRole;
}

const variantMap = {
	primary: "greenMuted",
	secondary: "secondary",
	danger: "destructive",
	outline: "outlineMuted",
} as const;

export function ChatOptions({
	chatSessionId,
	currentStep,
	userRole,
}: ChatOptionsProps) {
	const [isPending, startTransition] = useTransition();
	const router = useRouter();

	const options = getOptionsForRole(currentStep, userRole);

	const handleOptionClick = (optionKey: string) => {
		startTransition(async () => {
			const result = await selectChatOption(chatSessionId, optionKey);
			if (result.success) {
				router.refresh();
			} else {
				toast.error(result.error || "Failed to process selection");
			}
		});
	};

	if (options.length === 0) return null;

	return (
		<div className='flex flex-wrap gap-3 justify-center'>
			{options.map((option) => (
				<Button
					key={option.key}
					variant={variantMap[option.variant]}
					onClick={() => handleOptionClick(option.key)}
					disabled={isPending}
					className='text-wrap h-auto py-2'
				>
					{isPending ? "Processing..." : option.label}
				</Button>
			))}
		</div>
	);
}
```

---

## 13. Environment Variables

### Server Environment (`src/data/env/server.ts`)

```typescript
import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const env = createEnv({
	server: {
		SUPABASE_DB_URL: z.string().min(1),
		CLERK_SECRET_KEY: z.string().min(1),
		CLERK_WEBHOOK_SECRET: z.string().min(1),
	},
	experimental__runtimeEnv: process.env,
});
```

### Client Environment (`src/data/env/client.ts`)

```typescript
import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const env = createEnv({
	client: {
		NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: z.string().min(1),
		NEXT_PUBLIC_CLERK_SIGN_UP_URL: z.string().min(1),
		NEXT_PUBLIC_CLERK_SIGN_IN_URL: z.string().min(1),
		NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL: z.string().min(1),
		NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL: z.string().min(1),
		NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: z.string().min(1),
	},
	experimental__runtimeEnv: {
		NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY:
			process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
		NEXT_PUBLIC_CLERK_SIGN_UP_URL: process.env.NEXT_PUBLIC_CLERK_SIGN_UP_URL,
		NEXT_PUBLIC_CLERK_SIGN_IN_URL: process.env.NEXT_PUBLIC_CLERK_SIGN_IN_URL,
		NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL:
			process.env.NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL,
		NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL:
			process.env.NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL,
		NEXT_PUBLIC_GOOGLE_MAPS_API_KEY:
			process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY,
	},
});
```

**CRITICAL**: Always import `env` object, never use `process.env` directly.

---

## 14. API Routes

### Webhook Pattern

```typescript
// src/app/api/webhooks/{provider}/route.ts
import { headers } from "next/headers";

export async function POST(req: Request) {
	// 1. Extract headers for signature verification
	const headerPayload = await headers();
	const signature = headerPayload.get("x-signature");

	// 2. Verify signature
	if (!signature) {
		return new Response("Missing signature", { status: 400 });
	}

	// 3. Parse body
	const body = await req.text();

	// 4. Verify with webhook library (Svix, etc.)
	try {
		const event = verifyWebhook(body, signature);

		// 5. Handle event
		switch (event.type) {
			case "event.type":
				// Process event
				break;
		}

		return new Response("", { status: 200 });
	} catch (err) {
		return new Response("Invalid signature", { status: 400 });
	}
}
```

---

## 15. Error Handling

### Server Action Error Pattern

```typescript
export const someAction = async (data: SomeData) => {
	try {
		const result = await dbOperation(data);
		return { success: true, data: result };
	} catch (e) {
		const errorMessage = e instanceof Error ? e.message : "Operation failed";
		console.error("Action error:", e);
		return { success: false, error: true, message: errorMessage };
	}
};
```

### DB Operation Error Pattern

```typescript
export const insertSomething = async (data: InsertData) => {
	const [result] = await db.insert(SomeTable).values(data).returning();
	if (result == null) {
		throw new Error("Failed to insert: no result returned");
	}
	revalidateCache(result.id);
	return result;
};
```

### Client Error Handling

```typescript
const result = await someAction(data);

if (result.success) {
	toast.success("Operation successful!");
} else {
	toast.error(result.message || "Something went wrong");
}
```

---

## 16. Type Definitions

### Type Inference from Drizzle

```typescript
// Insert type (for creating)
type UserInsert = typeof UserTable.$inferInsert;

// Select type (for reading)
type UserSelect = typeof UserTable.$inferSelect;

// Partial for updates
type UserUpdate = Partial<UserInsert> & { id: string };
```

### Custom Type Definitions

Place in `src/data/typeOverrides/` or `src/features/{feature}/types/`:

```typescript
// src/features/address/types/address.ts
import type { AddressTable } from "@/drizzle/schema";

export type Address = typeof AddressTable.$inferSelect;
export type AddressInsert = typeof AddressTable.$inferInsert;

export interface AddressWithDistance extends Address {
	distance?: number;
}
```

---

## 17. Common Commands

```bash
# Development
npm run dev                    # Start dev server (Turbopack)
npm run build                  # Production build
npm run lint                   # Lint check

# Database (Drizzle)
npm run db:generate            # Generate migrations after schema changes
npm run db:migrate             # Apply migrations to database
npm run db:push                # Push schema directly (dev only)
npm run db:studio              # Open Drizzle Studio UI

# shadcn/ui Components
npx shadcn@latest add @shadcn/button      # Add button component
npx shadcn@latest add @shadcn/dialog      # Add dialog component
npx shadcn@latest add @shadcn/form        # Add form components
```

---

## 18. Code Generation Templates

### New Feature Checklist

When creating a new feature:

1. **Schema** (`src/drizzle/schema/{Feature}.ts`)

   - [ ] Define table with `id`, `createdAt`, `updatedAt`
   - [ ] Add relations
   - [ ] Export from `src/drizzle/schema.ts`
   - [ ] Run `npm run db:generate && npm run db:migrate`

2. **Feature Structure** (`src/features/{feature}/`)

   - [ ] `db/cache.ts` - Cache tags
   - [ ] `db/{feature}.ts` - CRUD operations
   - [ ] `schemas/{feature}.ts` - Zod validation
   - [ ] `actions/{feature}.ts` - Server actions
   - [ ] `components/` - React components

3. **Cache Tags** (add to `src/lib/dataCache.ts`)
   - [ ] Add to `TagType` union

### New Schema Template

```typescript
// src/drizzle/schema/{Feature}.ts
import { pgTable, text, uuid, boolean } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createdAt, id, updatedAt } from "../schemaHelper";
import { UserTable } from "./Users";

export const FeatureTable = pgTable("features", {
	id,
	userId: uuid().references(() => UserTable.id, { onDelete: "cascade" }),
	name: text().notNull(),
	isActive: boolean().default(true),
	createdAt,
	updatedAt,
});

export const FeatureRelationships = relations(FeatureTable, ({ one }) => ({
	user: one(UserTable, {
		fields: [FeatureTable.userId],
		references: [UserTable.id],
	}),
}));
```

### New Cache File Template

```typescript
// src/features/{feature}/db/cache.ts
import { getGlobalTag, getIdTag, getUserTag } from "@/lib/dataCache";
import { revalidateTag } from "next/cache";

export const getFeatureGlobalTag = () => getGlobalTag("features");
export const getFeatureIdTag = (id: string) => getIdTag("features", id);
export const getFeatureUserTag = (userId: string) =>
	getUserTag("features", userId);

export const revalidateFeatureCache = (id: string, userId: string) => {
	revalidateTag(getFeatureGlobalTag());
	revalidateTag(getFeatureIdTag(id));
	revalidateTag(getFeatureUserTag(userId));
};
```

---

## 19. Critical Rules & Gotchas

### Must Follow

1. **Turbopack Required**: Always use `--turbopack` flag (configured in npm scripts)

2. **"use cache" Directive**: Must be first line in async function

   ```typescript
   export const getData = async () => {
   	"use cache"; // FIRST LINE
   	cacheTag(getDataTag()); // Then cache tags
   	// ... rest of function
   };
   ```

3. **Import env correctly**:

   ```typescript
   // ✅ Correct
   import { env } from "@/data/env/server";

   // ❌ Wrong
   process.env.SOME_VAR;
   ```

4. **Icons**: Use Solar Icons (`@solar-icons/react`), NOT Lucide

   ```typescript
   import { HomeIcon } from "@solar-icons/react/ssr";
   ```

5. **shadcn/ui**: Uses `@shadcn` registry

   ```bash
   npx shadcn@latest add @shadcn/button
   ```

6. **Schema Changes**: Always run both commands

   ```bash
   npm run db:generate
   npm run db:migrate
   ```

7. **Windows Environment**: Use PowerShell for npm scripts

### Common Mistakes to Avoid

1. **Forgetting to revalidate cache** after mutations
2. **Not providing both `id` and `userId`** to revalidation functions
3. **Using Lucide icons** instead of Solar Icons
4. **Hardcoding process.env** instead of using env object
5. **Missing "use server"** directive in action files
6. **Not wrapping client components** with "use client"
7. **Forgetting to export** new schemas from barrel file

### Type Safety

1. Use `TableName.$inferInsert` for insert types
2. Use `TableName.$inferSelect` for select types
3. Enable `noUncheckedIndexedAccess` in tsconfig (already configured)
4. Always check for null after `.returning()` calls

---

## Quick Reference Card

| Task                    | Command/Pattern                                      |
| ----------------------- | ---------------------------------------------------- |
| Start dev server        | `npm run dev`                                        |
| Add DB migration        | `npm run db:generate && npm run db:migrate`          |
| Add shadcn component    | `npx shadcn@latest add @shadcn/{name}`               |
| Get current user        | `const { userId } = await getCurrentUser()`          |
| Add cache tag           | `cacheTag(getFeatureUserTag(userId))`                |
| Revalidate cache        | `revalidateTag(getFeatureUserTag(userId))`           |
| Create server action    | `"use server"` at top of file                        |
| Create client component | `"use client"` at top of file                        |
| Toast notification      | `toast.success("Message")` or `toast.error("Error")` |
| Form validation         | `zodResolver(MySchema)` with react-hook-form         |

---

_This document should be kept up-to-date as the project evolves. Last updated: January 2026_
