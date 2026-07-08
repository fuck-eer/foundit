# Better Error Handling System

**Status**: Pending  
**Priority**: High  
**Estimated Effort**: 3-4 days

---

## 1. Overview

Implement a comprehensive error handling system across the application to provide better user experience, easier debugging, and consistent error responses.

**Current State**: Basic try-catch blocks with generic error messages  
**Target State**: Centralized error handling with typed errors, proper logging, user-friendly messages, and recovery strategies

---

## 2. Problem Analysis

### 2.1 Current Issues

1. **Inconsistent Error Messages**
   - Generic "Something went wrong" messages everywhere
   - No context about what failed or why
   - Users don't know how to recover

2. **Poor Error Logging**
   - Errors logged inconsistently
   - No error tracking/monitoring
   - Difficult to debug production issues

3. **No Error Recovery**
   - Users hit dead ends
   - No retry mechanisms
   - No fallback states

4. **Developer Experience**
   - Hard to trace error sources
   - No error typing
   - Copy-paste error handling

---

## 3. Error Handling Architecture

### 3.1 Error Classification

```typescript
// src/lib/errors/types.ts

export enum ErrorType {
	// User errors (4xx equivalent)
	VALIDATION = "VALIDATION_ERROR",
	AUTHENTICATION = "AUTHENTICATION_ERROR",
	AUTHORIZATION = "AUTHORIZATION_ERROR",
	NOT_FOUND = "NOT_FOUND_ERROR",
	CONFLICT = "CONFLICT_ERROR",
	RATE_LIMIT = "RATE_LIMIT_ERROR",

	// Server errors (5xx equivalent)
	DATABASE = "DATABASE_ERROR",
	EXTERNAL_API = "EXTERNAL_API_ERROR",
	INTERNAL = "INTERNAL_ERROR",

	// Network errors
	NETWORK = "NETWORK_ERROR",
	TIMEOUT = "TIMEOUT_ERROR",

	// Business logic errors
	BUSINESS_LOGIC = "BUSINESS_LOGIC_ERROR",
}

export enum ErrorSeverity {
	LOW = "low", // Recoverable, user can retry
	MEDIUM = "medium", // Needs attention, partial functionality lost
	HIGH = "high", // Critical, feature broken
	CRITICAL = "critical", // Application-wide issue
}

export interface ErrorMetadata {
	userId?: string;
	action?: string;
	resource?: string;
	timestamp: Date;
	userAgent?: string;
	url?: string;
	stackTrace?: string;
	[key: string]: any;
}

export interface AppError {
	type: ErrorType;
	severity: ErrorSeverity;
	message: string; // User-facing message
	internalMessage?: string; // Developer/log message
	code: string; // Unique error code (e.g., "QR_001")
	metadata?: ErrorMetadata;
	recoverable: boolean;
	retryable: boolean;
	cause?: Error; // Original error
}
```

---

### 3.2 Custom Error Classes

```typescript
// src/lib/errors/AppError.ts

export class ApplicationError extends Error implements AppError {
	type: ErrorType;
	severity: ErrorSeverity;
	code: string;
	internalMessage?: string;
	metadata?: ErrorMetadata;
	recoverable: boolean;
	retryable: boolean;
	cause?: Error;

	constructor(config: {
		type: ErrorType;
		severity: ErrorSeverity;
		message: string;
		code: string;
		internalMessage?: string;
		metadata?: ErrorMetadata;
		recoverable?: boolean;
		retryable?: boolean;
		cause?: Error;
	}) {
		super(config.message);
		this.name = "ApplicationError";
		this.type = config.type;
		this.severity = config.severity;
		this.code = config.code;
		this.internalMessage = config.internalMessage;
		this.metadata = {
			...config.metadata,
			timestamp: new Date(),
		};
		this.recoverable = config.recoverable ?? true;
		this.retryable = config.retryable ?? false;
		this.cause = config.cause;

		// Capture stack trace
		if (Error.captureStackTrace) {
			Error.captureStackTrace(this, ApplicationError);
		}
	}
}

// Convenience error creators
export class ValidationError extends ApplicationError {
	constructor(message: string, details?: Record<string, any>, cause?: Error) {
		super({
			type: ErrorType.VALIDATION,
			severity: ErrorSeverity.LOW,
			message,
			code: "VAL_001",
			internalMessage: `Validation failed: ${message}`,
			metadata: details,
			recoverable: true,
			retryable: false,
			cause,
		});
	}
}

export class AuthenticationError extends ApplicationError {
	constructor(message: string = "Authentication required", cause?: Error) {
		super({
			type: ErrorType.AUTHENTICATION,
			severity: ErrorSeverity.MEDIUM,
			message,
			code: "AUTH_001",
			internalMessage: "User authentication failed",
			recoverable: true,
			retryable: false,
			cause,
		});
	}
}

export class DatabaseError extends ApplicationError {
	constructor(operation: string, resource: string, cause?: Error) {
		super({
			type: ErrorType.DATABASE,
			severity: ErrorSeverity.HIGH,
			message: "We're having trouble accessing your data. Please try again.",
			code: "DB_001",
			internalMessage: `Database ${operation} failed for ${resource}`,
			metadata: { operation, resource },
			recoverable: true,
			retryable: true,
			cause,
		});
	}
}

export class ExternalAPIError extends ApplicationError {
	constructor(
		service: string,
		operation: string,
		statusCode?: number,
		cause?: Error,
	) {
		super({
			type: ErrorType.EXTERNAL_API,
			severity: ErrorSeverity.HIGH,
			message:
				"A service we depend on is temporarily unavailable. Please try again in a moment.",
			code: "API_001",
			internalMessage: `${service} API ${operation} failed with status ${statusCode}`,
			metadata: { service, operation, statusCode },
			recoverable: true,
			retryable: true,
			cause,
		});
	}
}

export class NotFoundError extends ApplicationError {
	constructor(resource: string, id?: string) {
		super({
			type: ErrorType.NOT_FOUND,
			severity: ErrorSeverity.LOW,
			message: `${resource} not found.`,
			code: "404_001",
			internalMessage: `${resource}${id ? ` with ID ${id}` : ""} not found`,
			metadata: { resource, id },
			recoverable: false,
			retryable: false,
		});
	}
}

export class RateLimitError extends ApplicationError {
	constructor(retryAfter?: number) {
		super({
			type: ErrorType.RATE_LIMIT,
			severity: ErrorSeverity.MEDIUM,
			message: "You're doing that too fast. Please slow down and try again.",
			code: "RATE_001",
			internalMessage: "Rate limit exceeded",
			metadata: { retryAfter },
			recoverable: true,
			retryable: true,
		});
	}
}
```

---

### 3.3 Error Handler Utility

```typescript
// src/lib/errors/errorHandler.ts

import { ApplicationError } from "./AppError";
import { ErrorType, ErrorSeverity } from "./types";
import { logger } from "../logger";

export class ErrorHandler {
	/**
	 * Handle error and return user-safe response
	 */
	static handle(error: unknown): {
		success: false;
		error: true;
		message: string;
		code?: string;
		recoverable?: boolean;
		retryable?: boolean;
	} {
		// Application errors (our custom errors)
		if (error instanceof ApplicationError) {
			this.log(error);

			return {
				success: false,
				error: true,
				message: error.message,
				code: error.code,
				recoverable: error.recoverable,
				retryable: error.retryable,
			};
		}

		// Zod validation errors
		if (error && typeof error === "object" && "issues" in error) {
			const zodError = error as {
				issues: Array<{ path: string[]; message: string }>;
			};
			const message = zodError.issues
				.map((i) => `${i.path.join(".")}: ${i.message}`)
				.join(", ");

			this.log(new ValidationError(message));

			return {
				success: false,
				error: true,
				message: `Validation failed: ${message}`,
				code: "VAL_001",
				recoverable: true,
				retryable: false,
			};
		}

		// Standard JavaScript errors
		if (error instanceof Error) {
			const appError = new ApplicationError({
				type: ErrorType.INTERNAL,
				severity: ErrorSeverity.HIGH,
				message: "An unexpected error occurred. Please try again.",
				code: "INT_001",
				internalMessage: error.message,
				metadata: { stack: error.stack },
				recoverable: true,
				retryable: true,
				cause: error,
			});

			this.log(appError);

			return {
				success: false,
				error: true,
				message: appError.message,
				code: appError.code,
				recoverable: appError.recoverable,
				retryable: appError.retryable,
			};
		}

		// Unknown errors
		const unknownError = new ApplicationError({
			type: ErrorType.INTERNAL,
			severity: ErrorSeverity.CRITICAL,
			message: "An unexpected error occurred. Our team has been notified.",
			code: "UNK_001",
			internalMessage: "Unknown error type",
			metadata: { error: String(error) },
			recoverable: false,
			retryable: false,
		});

		this.log(unknownError);

		return {
			success: false,
			error: true,
			message: unknownError.message,
			code: unknownError.code,
		};
	}

	/**
	 * Log error based on severity
	 */
	private static log(error: ApplicationError): void {
		const logData = {
			type: error.type,
			severity: error.severity,
			code: error.code,
			message: error.internalMessage || error.message,
			metadata: error.metadata,
			stack: error.stack,
			cause: error.cause?.message,
		};

		switch (error.severity) {
			case ErrorSeverity.LOW:
				logger.info("Low severity error", logData);
				break;
			case ErrorSeverity.MEDIUM:
				logger.warn("Medium severity error", logData);
				break;
			case ErrorSeverity.HIGH:
				logger.error("High severity error", logData);
				// TODO: Send to error tracking service (Sentry, etc.)
				break;
			case ErrorSeverity.CRITICAL:
				logger.fatal("Critical error", logData);
				// TODO: Send alert to team
				break;
		}
	}

	/**
	 * Check if error is retryable
	 */
	static isRetryable(error: unknown): boolean {
		return error instanceof ApplicationError && error.retryable;
	}

	/**
	 * Check if error is recoverable
	 */
	static isRecoverable(error: unknown): boolean {
		return error instanceof ApplicationError && error.recoverable;
	}
}
```

---

### 3.4 Logger Setup

```typescript
// src/lib/logger.ts

type LogLevel = "debug" | "info" | "warn" | "error" | "fatal";

interface LogEntry {
	level: LogLevel;
	message: string;
	timestamp: string;
	data?: any;
}

class Logger {
	private isDevelopment = process.env.NODE_ENV === "development";

	private log(level: LogLevel, message: string, data?: any): void {
		const entry: LogEntry = {
			level,
			message,
			timestamp: new Date().toISOString(),
			data,
		};

		// Console logging
		if (this.isDevelopment) {
			console[level === "fatal" ? "error" : level](
				`[${entry.timestamp}] ${level.toUpperCase()}: ${message}`,
				data || "",
			);
		}

		// Production: Send to logging service
		if (!this.isDevelopment && (level === "error" || level === "fatal")) {
			// TODO: Send to logging service (e.g., Logtail, Datadog, CloudWatch)
			// this.sendToLoggingService(entry);
		}
	}

	debug(message: string, data?: any): void {
		this.log("debug", message, data);
	}

	info(message: string, data?: any): void {
		this.log("info", message, data);
	}

	warn(message: string, data?: any): void {
		this.log("warn", message, data);
	}

	error(message: string, data?: any): void {
		this.log("error", message, data);
	}

	fatal(message: string, data?: any): void {
		this.log("fatal", message, data);
	}
}

export const logger = new Logger();
```

---

## 4. Server Actions Integration

### 4.1 Updated Server Action Pattern

```typescript
// src/features/qr/actions/qr.ts

"use server";

import { getCurrentUser } from "@/services/clerk";
import { QrSchema } from "../schemas/qr";
import { insertQr } from "../db/qr";
import type { z } from "zod";
import { ErrorHandler } from "@/lib/errors/errorHandler";
import {
	AuthenticationError,
	DatabaseError,
	ValidationError,
} from "@/lib/errors/AppError";

export const addQrCode = async (
	unsafeData: z.infer<typeof QrSchema>,
	qrCode: string,
) => {
	try {
		// 1. Validate input
		const data = QrSchema.parse(unsafeData);

		// 2. Get current user
		const userData = await getCurrentUser();
		if (userData.userId == null) {
			// Return redirect for auth errors
			return userData.redirectToSignIn();
		}

		// 3. Execute operation
		const generatedQRCode = await insertQr({
			userId: userData.userId,
			qrCode: qrCode,
			qrName: data.qrName,
			isActive: data.isActive ?? true,
		});

		return {
			success: true,
			data: generatedQRCode,
		};
	} catch (e) {
		// Centralized error handling
		return ErrorHandler.handle(e);
	}
};
```

### 4.2 Database Operations with Better Errors

```typescript
// src/features/qr/db/qr.ts

import { db } from "@/drizzle/db";
import { QRCodeTable } from "@/drizzle/schema";
import { and, desc, eq } from "drizzle-orm";
import { revalidateQrCache } from "./cache";
import { DatabaseError, NotFoundError } from "@/lib/errors/AppError";

export const insertQr = async (data: typeof QRCodeTable.$inferInsert) => {
	try {
		const [newQr] = await db.insert(QRCodeTable).values(data).returning();

		if (newQr == null) {
			throw new DatabaseError("insert", "QR code");
		}

		revalidateQrCache(newQr.id, newQr.userId!);
		return newQr;
	} catch (e) {
		// Check for specific database errors
		if (e && typeof e === "object" && "code" in e) {
			const pgError = e as { code: string; detail?: string };

			// Duplicate key error
			if (pgError.code === "23505") {
				throw new DatabaseError(
					"insert",
					"QR code (duplicate entry)",
					e as Error,
				);
			}

			// Foreign key violation
			if (pgError.code === "23503") {
				throw new NotFoundError("User", data.userId);
			}
		}

		// Re-throw if already ApplicationError
		if (e instanceof ApplicationError) {
			throw e;
		}

		// Wrap unknown database errors
		throw new DatabaseError("insert", "QR code", e as Error);
	}
};

export const getQrById = async (id: string, userId: string) => {
	try {
		const qr = await db.query.QRCodeTable.findFirst({
			where: and(
				eq(QRCodeTable.id, id),
				eq(QRCodeTable.userId, userId),
				eq(QRCodeTable.isActive, true),
			),
		});

		if (!qr) {
			throw new NotFoundError("QR code", id);
		}

		return qr;
	} catch (e) {
		if (e instanceof ApplicationError) {
			throw e;
		}
		throw new DatabaseError("read", "QR code", e as Error);
	}
};
```

---

## 5. External API Error Handling

### 5.1 Delivery Provider Errors

```typescript
// src/services/delivery/{provider}.ts

import { ExternalAPIError } from "@/lib/errors/AppError";

export class DeliveryProvider {
	async createOrder(params: CreateOrderParams): Promise<OrderResponse> {
		try {
			const response = await fetch(`${this.baseUrl}/orders`, {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${this.apiKey}`,
				},
				body: JSON.stringify(params),
				signal: AbortSignal.timeout(10000), // 10 second timeout
			});

			if (!response.ok) {
				const errorData = await response.json().catch(() => ({}));

				throw new ExternalAPIError(
					"Delivery Provider",
					"createOrder",
					response.status,
					new Error(errorData.message || response.statusText),
				);
			}

			return await response.json();
		} catch (e) {
			// Network/timeout errors
			if (e instanceof TypeError || e.name === "AbortError") {
				throw new ExternalAPIError(
					"Delivery Provider",
					"createOrder",
					undefined,
					e as Error,
				);
			}

			// Re-throw ApplicationErrors
			if (e instanceof ApplicationError) {
				throw e;
			}

			// Unknown errors
			throw new ExternalAPIError(
				"Delivery Provider",
				"createOrder",
				undefined,
				e as Error,
			);
		}
	}
}
```

---

## 6. Client-Side Error Boundaries

### 6.1 Global Error Boundary

```tsx
// src/components/errors/ErrorBoundary.tsx

"use client";

import { Component, ReactNode } from "react";
import { Button } from "@/components/ui/button";

interface Props {
	children: ReactNode;
	fallback?: ReactNode;
}

interface State {
	hasError: boolean;
	error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
	constructor(props: Props) {
		super(props);
		this.state = { hasError: false };
	}

	static getDerivedStateFromError(error: Error): State {
		return { hasError: true, error };
	}

	componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
		console.error("ErrorBoundary caught:", error, errorInfo);
		// TODO: Send to error tracking service
	}

	render() {
		if (this.state.hasError) {
			return (
				this.props.fallback || (
					<div className='flex flex-col items-center justify-center min-h-screen p-4'>
						<div className='text-center max-w-md'>
							<h2 className='text-2xl font-bold mb-4'>Something went wrong</h2>
							<p className='text-muted-foreground mb-6'>
								We're sorry for the inconvenience. Please try refreshing the
								page.
							</p>
							<div className='flex gap-3 justify-center'>
								<Button onClick={() => window.location.reload()}>
									Refresh Page
								</Button>
								<Button
									variant='outline'
									onClick={() => (window.location.href = "/")}
								>
									Go Home
								</Button>
							</div>
						</div>
					</div>
				)
			);
		}

		return this.props.children;
	}
}
```

### 6.2 Feature-Specific Error Boundaries

```tsx
// src/features/qr/components/QrErrorBoundary.tsx

export function QrErrorBoundary({ children }: { children: ReactNode }) {
	return (
		<ErrorBoundary
			fallback={
				<div className='p-4 border border-destructive/50 rounded-lg'>
					<p className='text-destructive font-semibold mb-2'>QR Code Error</p>
					<p className='text-sm text-muted-foreground'>
						There was a problem loading your QR codes. Please try again.
					</p>
					<Button
						variant='outline'
						size='sm'
						className='mt-3'
						onClick={() => window.location.reload()}
					>
						Retry
					</Button>
				</div>
			}
		>
			{children}
		</ErrorBoundary>
	);
}
```

---

## 7. Global Error Pages

### 7.1 Not Found Page

```tsx
// src/app/not-found.tsx

import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
	return (
		<div className='flex flex-col items-center justify-center min-h-screen'>
			<h1 className='text-6xl font-bold mb-4'>404</h1>
			<h2 className='text-2xl font-semibold mb-2'>Page Not Found</h2>
			<p className='text-muted-foreground mb-6'>
				The page you're looking for doesn't exist.
			</p>
			<Link href='/'>
				<Button>Go Home</Button>
			</Link>
		</div>
	);
}
```

### 7.2 Global Error Page

```tsx
// src/app/error.tsx

"use client";

import { Button } from "@/components/ui/button";
import { useEffect } from "react";

export default function Error({
	error,
	reset,
}: {
	error: Error & { digest?: string };
	reset: () => void;
}) {
	useEffect(() => {
		// Log error to error tracking service
		console.error("Global error:", error);
	}, [error]);

	return (
		<div className='flex flex-col items-center justify-center min-h-screen p-4'>
			<div className='text-center max-w-md'>
				<h2 className='text-2xl font-bold mb-4'>Something went wrong</h2>
				<p className='text-muted-foreground mb-6'>
					We encountered an unexpected error. Please try again.
				</p>
				<div className='flex gap-3 justify-center'>
					<Button onClick={reset}>Try Again</Button>
					<Button
						variant='outline'
						onClick={() => (window.location.href = "/")}
					>
						Go Home
					</Button>
				</div>
			</div>
		</div>
	);
}
```

---

## 8. Retry Mechanism

### 8.1 Retry Utility

```typescript
// src/lib/retry.ts

export interface RetryOptions {
	maxAttempts?: number;
	delayMs?: number;
	backoffMultiplier?: number;
	shouldRetry?: (error: unknown) => boolean;
}

export async function withRetry<T>(
	fn: () => Promise<T>,
	options: RetryOptions = {},
): Promise<T> {
	const {
		maxAttempts = 3,
		delayMs = 1000,
		backoffMultiplier = 2,
		shouldRetry = () => true,
	} = options;

	let lastError: unknown;

	for (let attempt = 1; attempt <= maxAttempts; attempt++) {
		try {
			return await fn();
		} catch (error) {
			lastError = error;

			// Don't retry if not allowed
			if (!shouldRetry(error)) {
				throw error;
			}

			// Don't retry on last attempt
			if (attempt === maxAttempts) {
				throw error;
			}

			// Calculate delay with exponential backoff
			const delay = delayMs * Math.pow(backoffMultiplier, attempt - 1);

			// Wait before retrying
			await new Promise((resolve) => setTimeout(resolve, delay));
		}
	}

	throw lastError;
}
```

### 8.2 Usage in Server Actions

```typescript
import { withRetry } from "@/lib/retry";
import { ErrorHandler } from "@/lib/errors/errorHandler";

export const createDeliveryOrder = async (params: OrderParams) => {
	try {
		const order = await withRetry(() => deliveryProvider.createOrder(params), {
			maxAttempts: 3,
			delayMs: 1000,
			shouldRetry: (error) => ErrorHandler.isRetryable(error),
		});

		return { success: true, data: order };
	} catch (e) {
		return ErrorHandler.handle(e);
	}
};
```

---

## 9. Error Tracking Integration

### 9.1 Sentry Setup (Optional)

```typescript
// src/lib/errors/tracking.ts

import * as Sentry from "@sentry/nextjs";

export function initErrorTracking(): void {
	if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
		Sentry.init({
			dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
			environment: process.env.NODE_ENV,
			tracesSampleRate: 1.0,
		});
	}
}

export function captureError(
	error: Error,
	context?: Record<string, any>,
): void {
	if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
		Sentry.captureException(error, {
			extra: context,
		});
	}
}
```

---

## 10. Implementation Plan

### Phase 1: Core Error Infrastructure (Day 1)

- [ ] Create error types and classes
- [ ] Implement ErrorHandler utility
- [ ] Set up logger
- [ ] Create error boundaries

### Phase 2: Server Actions (Day 2)

- [ ] Update all server actions to use ErrorHandler
- [ ] Update database operations with typed errors
- [ ] Add retry mechanism for API calls

### Phase 3: Client-Side (Day 3)

- [ ] Add error boundaries to features
- [ ] Create global error pages
- [ ] Implement error recovery UI

### Phase 4: External APIs (Day 4)

- [ ] Update delivery provider error handling
- [ ] Update Clerk integration errors
- [ ] Add timeout handling

---

## 11. Migration Guide

### Before (Current Pattern):

```typescript
try {
	const result = await someOperation();
	return result;
} catch (e) {
	return {
		error: true,
		message: "Failed to do something",
		log: e,
	};
}
```

### After (New Pattern):

```typescript
try {
	const result = await someOperation();
	return { success: true, data: result };
} catch (e) {
	return ErrorHandler.handle(e);
}
```

---

## 12. Success Criteria

- ✅ All server actions use ErrorHandler
- ✅ User-friendly error messages throughout
- ✅ Errors logged with proper context
- ✅ Critical errors tracked in monitoring
- ✅ Retry mechanisms for transient failures
- ✅ Error boundaries prevent app crashes
- ✅ 404 and error pages properly styled
- ✅ Developers can easily trace errors

---

**Document Owner**: Development Team  
**Created**: February 13, 2026  
**Status**: Ready for Implementation  
**Priority**: High
