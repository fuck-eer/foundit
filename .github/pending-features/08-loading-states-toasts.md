# Loading States and API Error Toasts

**Status**: Pending  
**Priority**: Medium-High  
**Estimated Effort**: 2-3 days

---

## 1. Overview

Implement consistent loading states and error feedback throughout the application to improve user experience and provide clear visual feedback for all async operations.

**Current State**: Some loading states exist, but inconsistent; errors often fail silently or show generic messages  
**Target State**: All async operations show loading indicators; all errors display user-friendly toast notifications with actionable feedback

---

## 2. Problem Analysis

### 2.1 Current Issues

1. **Inconsistent Loading States**
   - Some buttons show "Loading..." text only
   - No global loading indicator for page transitions
   - Forms lack proper submission states
   - Data fetching lacks skeleton screens

2. **Poor Error Feedback**
   - Errors fail silently
   - No visual feedback when API calls fail
   - Users don't know if action succeeded or failed
   - No guidance on how to recover

3. **User Experience Gaps**
   - Unclear when app is processing
   - Multiple clicks on buttons during loading
   - No feedback for background operations
   - Frustration from unclear states

---

## 3. Loading States Architecture

### 3.1 Loading State Types

| Type                   | Use Case                  | Component                | Example                 |
| ---------------------- | ------------------------- | ------------------------ | ----------------------- |
| **Button Loading**     | Form submissions, actions | Button with spinner      | "Creating QR Code..."   |
| **Skeleton Screens**   | Data fetching, page load  | Skeleton components      | Gray placeholder shapes |
| **Spinner Overlays**   | Full-screen operations    | Loading overlay          | Modal with spinner      |
| **Progress Bars**      | Multi-step processes      | Progress indicator       | "Step 2 of 3"           |
| **Inline Spinners**    | Small async operations    | Small spinner icon       | Refreshing data icon    |
| **Suspense Fallbacks** | React Suspense boundaries | Server Component loading | Streaming UI            |

---

### 3.2 Loading Component Library

#### 3.2.1 Button Loading State

```tsx
// src/components/ui/button.tsx (enhancement)

import { Loader2Icon } from "@solar-icons/react/outline";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
	// ... existing props
	loading?: boolean;
	loadingText?: string;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
	({ loading, loadingText, disabled, children, ...props }, ref) => {
		return (
			<button ref={ref} disabled={disabled || loading} {...props}>
				{loading ? (
					<>
						<Loader2Icon className='size-4 animate-spin mr-2' />
						{loadingText || children}
					</>
				) : (
					children
				)}
			</button>
		);
	},
);
```

**Usage**:

```tsx
<Button loading={isPending} loadingText='Creating...'>
	Create QR Code
</Button>
```

---

#### 3.2.2 Skeleton Components

```tsx
// src/components/ui/skeleton.tsx

import { cn } from "@/lib/utils";

export function Skeleton({
	className,
	...props
}: React.HTMLAttributes<HTMLDivElement>) {
	return (
		<div
			className={cn("animate-pulse rounded-md bg-muted/50", className)}
			{...props}
		/>
	);
}

// Preset skeletons for common patterns
export function SkeletonCard() {
	return (
		<div className='rounded-lg border p-4 space-y-3'>
			<Skeleton className='h-4 w-3/4' />
			<Skeleton className='h-4 w-1/2' />
			<div className='flex gap-2 mt-4'>
				<Skeleton className='h-8 w-20' />
				<Skeleton className='h-8 w-20' />
			</div>
		</div>
	);
}

export function SkeletonTable() {
	return (
		<div className='space-y-2'>
			{Array.from({ length: 5 }).map((_, i) => (
				<div key={i} className='flex gap-4'>
					<Skeleton className='h-12 flex-1' />
					<Skeleton className='h-12 w-24' />
					<Skeleton className='h-12 w-24' />
				</div>
			))}
		</div>
	);
}

export function SkeletonText({ lines = 3 }: { lines?: number }) {
	return (
		<div className='space-y-2'>
			{Array.from({ length: lines }).map((_, i) => (
				<Skeleton
					key={i}
					className={cn("h-4", i === lines - 1 ? "w-2/3" : "w-full")}
				/>
			))}
		</div>
	);
}
```

**Usage**:

```tsx
// While data is loading
{
	isLoading ? <SkeletonCard /> : <QrCard data={qrData} />;
}
```

---

#### 3.2.3 Loading Overlay

```tsx
// src/components/ui/loading-overlay.tsx

import { Loader2Icon } from "@solar-icons/react/outline";
import { cn } from "@/lib/utils";

interface LoadingOverlayProps {
	isLoading: boolean;
	message?: string;
	fullScreen?: boolean;
}

export function LoadingOverlay({
	isLoading,
	message,
	fullScreen = false,
}: LoadingOverlayProps) {
	if (!isLoading) return null;

	return (
		<div
			className={cn(
				"flex flex-col items-center justify-center bg-background/80 backdrop-blur-sm z-50",
				fullScreen ? "fixed inset-0" : "absolute inset-0",
			)}
		>
			<Loader2Icon className='size-8 animate-spin text-primary' />
			{message && (
				<p className='mt-4 text-sm text-muted-foreground'>{message}</p>
			)}
		</div>
	);
}
```

**Usage**:

```tsx
<div className='relative min-h-[400px]'>
	<LoadingOverlay isLoading={isProcessing} message='Processing order...' />
	{/* Content */}
</div>
```

---

#### 3.2.4 Progress Indicator

```tsx
// src/components/ui/progress.tsx (enhance existing)

import { Progress as ShadcnProgress } from "@/components/ui/progress";

interface ProgressWithLabelProps {
	value: number;
	label?: string;
	showPercentage?: boolean;
}

export function ProgressWithLabel({
	value,
	label,
	showPercentage = true,
}: ProgressWithLabelProps) {
	return (
		<div className='space-y-2'>
			{label && (
				<div className='flex justify-between text-sm'>
					<span className='text-muted-foreground'>{label}</span>
					{showPercentage && <span className='font-medium'>{value}%</span>}
				</div>
			)}
			<ShadcnProgress value={value} />
		</div>
	);
}

export function StepProgress({
	currentStep,
	totalSteps,
	steps,
}: {
	currentStep: number;
	totalSteps: number;
	steps?: string[];
}) {
	return (
		<div className='space-y-4'>
			<div className='flex justify-between'>
				{steps ? (
					steps.map((step, index) => (
						<div
							key={index}
							className={cn(
								"flex-1 text-center text-sm",
								index < currentStep
									? "text-primary font-medium"
									: index === currentStep
										? "text-foreground font-semibold"
										: "text-muted-foreground",
							)}
						>
							{step}
						</div>
					))
				) : (
					<span className='text-sm text-muted-foreground'>
						Step {currentStep} of {totalSteps}
					</span>
				)}
			</div>
			<ProgressWithLabel
				value={(currentStep / totalSteps) * 100}
				showPercentage={false}
			/>
		</div>
	);
}
```

---

### 3.3 React Suspense Integration

```tsx
// src/app/dashboard/qr/page.tsx

import { Suspense } from "react";
import { SkeletonCard } from "@/components/ui/skeleton";

export default function QrPage() {
	return (
		<div className='space-y-6'>
			<h1>My QR Codes</h1>

			<Suspense
				fallback={
					<div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'>
						{Array.from({ length: 6 }).map((_, i) => (
							<SkeletonCard key={i} />
						))}
					</div>
				}
			>
				<QrCodeList />
			</Suspense>
		</div>
	);
}
```

---

## 4. Toast Notification System

### 4.1 Enhanced Toast Configuration

```typescript
// src/lib/toast.ts

import { toast } from "sonner";
import type { ExternalToast } from "sonner";

export const showToast = {
	success: (message: string, options?: ExternalToast) => {
		toast.success(message, {
			duration: 4000,
			...options,
		});
	},

	error: (
		message: string,
		options?: ExternalToast & { retry?: () => void },
	) => {
		const { retry, ...toastOptions } = options || {};

		toast.error(message, {
			duration: 6000,
			action: retry
				? {
						label: "Retry",
						onClick: retry,
					}
				: undefined,
			...toastOptions,
		});
	},

	warning: (message: string, options?: ExternalToast) => {
		toast.warning(message, {
			duration: 5000,
			...options,
		});
	},

	info: (message: string, options?: ExternalToast) => {
		toast.info(message, {
			duration: 4000,
			...options,
		});
	},

	promise: <T>(
		promise: Promise<T>,
		messages: {
			loading: string;
			success: string | ((data: T) => string);
			error: string | ((error: any) => string);
		},
	) => {
		return toast.promise(promise, messages);
	},

	loading: (message: string, options?: ExternalToast) => {
		return toast.loading(message, options);
	},

	dismiss: (toastId?: string | number) => {
		toast.dismiss(toastId);
	},
};
```

---

### 4.2 API Error Toast Handler

```typescript
// src/lib/toast/apiErrorToast.ts

import { showToast } from "@/lib/toast";

interface ApiErrorResponse {
	success: false;
	error: true;
	message: string;
	code?: string;
	recoverable?: boolean;
	retryable?: boolean;
}

export function handleApiError(
	error: ApiErrorResponse,
	retry?: () => void,
): void {
	const { message, retryable } = error;

	// Show error toast with retry option if applicable
	if (retryable && retry) {
		showToast.error(message, {
			retry,
			description: "Click retry to try again",
		});
	} else {
		showToast.error(message);
	}
}

export function handleApiSuccess(message: string, description?: string): void {
	showToast.success(message, { description });
}
```

---

## 5. Server Action Integration

### 5.1 Client Component with Loading & Toasts

```tsx
// src/features/qr/components/QrForm.tsx

"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "@/components/ui/button";
import { addQrCode } from "../actions/qr";
import { QrSchema, type QrFormData } from "../schemas/qr";
import { showToast } from "@/lib/toast";
import { handleApiError } from "@/lib/toast/apiErrorToast";

export function QrForm({ onSuccess }: { onSuccess?: () => void }) {
	const [isPending, startTransition] = useTransition();
	const router = useRouter();

	const form = useForm<QrFormData>({
		resolver: zodResolver(QrSchema),
		defaultValues: {
			qrName: "",
			isActive: true,
		},
	});

	async function onSubmit(data: QrFormData) {
		startTransition(async () => {
			// Show loading toast
			const loadingToast = showToast.loading("Creating QR code...");

			try {
				const qrCode = generateQRCode();
				const result = await addQrCode(data, qrCode);

				// Dismiss loading toast
				showToast.dismiss(loadingToast);

				if ("error" in result && result.error) {
					// Handle error with retry
					handleApiError(result, () => onSubmit(data));
					return;
				}

				// Success
				showToast.success("QR code created successfully!", {
					description: `"${data.qrName}" is ready to use`,
				});

				form.reset();
				onSuccess?.();
				router.refresh();
			} catch (error) {
				showToast.dismiss(loadingToast);
				showToast.error("An unexpected error occurred");
			}
		});
	}

	return (
		<form onSubmit={form.handleSubmit(onSubmit)}>
			{/* Form fields */}

			<Button
				type='submit'
				loading={isPending}
				loadingText='Creating...'
				disabled={!form.formState.isValid}
			>
				Create QR Code
			</Button>
		</form>
	);
}
```

---

### 5.2 Promise-Based Toast Pattern

```tsx
async function handleDelete(id: string) {
	showToast.promise(deleteQrCode(id), {
		loading: "Deleting QR code...",
		success: "QR code deleted successfully",
		error: (err) => err.message || "Failed to delete QR code",
	});
}
```

---

## 6. Feature-Specific Implementations

### 6.1 QR Management Page

```tsx
// src/app/dashboard/qr/page.tsx

import { Suspense } from "react";
import { SkeletonCard } from "@/components/ui/skeleton";
import { QrCodeGrid } from "@/features/qr/components/QrCodeGrid";

export default function QrPage() {
	return (
		<PageLayout>
			<div className='space-y-6'>
				<div className='flex justify-between items-center'>
					<h1 className='text-3xl font-bold'>My QR Codes</h1>
					<CreateQrButton />
				</div>

				<Suspense
					fallback={
						<div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'>
							{Array.from({ length: 6 }).map((_, i) => (
								<SkeletonCard key={i} />
							))}
						</div>
					}
				>
					<QrCodeGrid />
				</Suspense>
			</div>
		</PageLayout>
	);
}
```

---

### 6.2 Chat Interface

```tsx
// src/app/chats/[chatId]/page.tsx

import { Suspense } from "react";
import { SkeletonText } from "@/components/ui/skeleton";
import { ChatMessages } from "@/features/chatSessions/components/ChatMessages";

export default function ChatPage({ params }: { params: { chatId: string } }) {
	return (
		<div className='flex flex-col h-full'>
			<Suspense
				fallback={
					<div className='flex-1 p-4 space-y-4'>
						{Array.from({ length: 5 }).map((_, i) => (
							<SkeletonText key={i} lines={2} />
						))}
					</div>
				}
			>
				<ChatMessages chatId={params.chatId} />
			</Suspense>

			<MessageInput chatId={params.chatId} />
		</div>
	);
}
```

---

### 6.3 Address Selection

```tsx
// src/features/address/components/AddressSelector.tsx

"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { selectAddress } from "../actions/address";
import { showToast } from "@/lib/toast";
import { handleApiError } from "@/lib/toast/apiErrorToast";

export function AddressSelector({ addresses, chatId }: Props) {
	const [selectedId, setSelectedId] = useState<string | null>(null);
	const [isPending, startTransition] = useTransition();

	const handleSelect = (addressId: string) => {
		setSelectedId(addressId);

		startTransition(async () => {
			const result = await selectAddress(chatId, addressId);

			if ("error" in result && result.error) {
				setSelectedId(null);
				handleApiError(result, () => handleSelect(addressId));
				return;
			}

			showToast.success("Address selected successfully");
		});
	};

	return (
		<div className='space-y-3'>
			{addresses.map((address) => (
				<AddressCard
					key={address.id}
					address={address}
					selected={address.id === selectedId}
					disabled={isPending}
					onSelect={() => handleSelect(address.id)}
				/>
			))}
		</div>
	);
}
```

---

## 7. Global Loading Indicators

### 7.1 Top Loading Bar

```tsx
// src/components/ui/top-loader.tsx

"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import NProgress from "nprogress";
import "nprogress/nprogress.css";

// Configure NProgress
NProgress.configure({
	showSpinner: false,
	trickleSpeed: 200,
	minimum: 0.08,
});

export function TopLoader() {
	const pathname = usePathname();
	const searchParams = useSearchParams();

	useEffect(() => {
		NProgress.done();
	}, [pathname, searchParams]);

	return null;
}

// Add to layout
// <TopLoader />
```

---

### 7.2 Global Loading Context

```tsx
// src/providers/LoadingProvider.tsx

"use client";

import { createContext, useContext, useState, ReactNode } from "react";
import { LoadingOverlay } from "@/components/ui/loading-overlay";

interface LoadingContextType {
	isLoading: boolean;
	setLoading: (loading: boolean, message?: string) => void;
}

const LoadingContext = createContext<LoadingContextType | undefined>(undefined);

export function LoadingProvider({ children }: { children: ReactNode }) {
	const [isLoading, setIsLoading] = useState(false);
	const [message, setMessage] = useState<string | undefined>();

	const setLoading = (loading: boolean, msg?: string) => {
		setIsLoading(loading);
		setMessage(msg);
	};

	return (
		<LoadingContext.Provider value={{ isLoading, setLoading }}>
			{children}
			<LoadingOverlay isLoading={isLoading} message={message} fullScreen />
		</LoadingContext.Provider>
	);
}

export function useLoading() {
	const context = useContext(LoadingContext);
	if (!context) {
		throw new Error("useLoading must be used within LoadingProvider");
	}
	return context;
}
```

---

## 8. Error State Components

### 8.1 Empty State

```tsx
// src/components/ui/empty-state.tsx

import { Button } from "./button";

interface EmptyStateProps {
	icon?: React.ReactNode;
	title: string;
	description?: string;
	action?: {
		label: string;
		onClick: () => void;
	};
}

export function EmptyState({
	icon,
	title,
	description,
	action,
}: EmptyStateProps) {
	return (
		<div className='flex flex-col items-center justify-center py-12 text-center'>
			{icon && <div className='mb-4 text-muted-foreground'>{icon}</div>}
			<h3 className='text-lg font-semibold mb-2'>{title}</h3>
			{description && (
				<p className='text-sm text-muted-foreground mb-6 max-w-md'>
					{description}
				</p>
			)}
			{action && <Button onClick={action.onClick}>{action.label}</Button>}
		</div>
	);
}
```

**Usage**:

```tsx
{
	qrCodes.length === 0 && (
		<EmptyState
			icon={<QrCodeIcon className='size-16' />}
			title='No QR codes yet'
			description='Create your first QR code to get started protecting your valuables.'
			action={{
				label: "Create QR Code",
				onClick: () => setShowModal(true),
			}}
		/>
	);
}
```

---

### 8.2 Error State

```tsx
// src/components/ui/error-state.tsx

import { Button } from "./button";
import { AlertTriangleIcon } from "@solar-icons/react/outline";

interface ErrorStateProps {
	title?: string;
	description?: string;
	retry?: () => void;
}

export function ErrorState({
	title = "Something went wrong",
	description = "We encountered an error. Please try again.",
	retry,
}: ErrorStateProps) {
	return (
		<div className='flex flex-col items-center justify-center py-12 text-center'>
			<AlertTriangleIcon className='size-16 text-destructive mb-4' />
			<h3 className='text-lg font-semibold mb-2'>{title}</h3>
			<p className='text-sm text-muted-foreground mb-6 max-w-md'>
				{description}
			</p>
			{retry && (
				<Button variant='outline' onClick={retry}>
					Try Again
				</Button>
			)}
		</div>
	);
}
```

---

## 9. Implementation Checklist

### Phase 1: Core Components (Day 1)

- [ ] Enhance Button component with loading prop
- [ ] Create Skeleton components
- [ ] Create LoadingOverlay component
- [ ] Create ProgressWithLabel component
- [ ] Set up enhanced toast utilities

### Phase 2: Global Integration (Day 2)

- [ ] Add TopLoader to layout
- [ ] Add LoadingProvider
- [ ] Create ErrorState and EmptyState components
- [ ] Update global error pages

### Phase 3: Feature Integration (Day 2-3)

- [ ] Add loading states to all forms
- [ ] Add Suspense boundaries to async pages
- [ ] Update all server action calls with toasts
- [ ] Add skeleton screens to data lists
- [ ] Add error states to empty data scenarios

### Phase 4: Polish & Testing (Day 3)

- [ ] Test all loading states
- [ ] Test error scenarios
- [ ] Verify toast messages are clear
- [ ] Check mobile responsiveness
- [ ] Accessibility audit

---

## 10. Testing Checklist

### Loading States

- [ ] Buttons show spinner during pending state
- [ ] Buttons are disabled during loading
- [ ] Skeleton screens appear before data loads
- [ ] Suspense fallbacks work correctly
- [ ] Loading overlays block interaction

### Toast Notifications

- [ ] Success toasts appear with green checkmark
- [ ] Error toasts appear with red indicator
- [ ] Error toasts include retry button when applicable
- [ ] Toasts auto-dismiss after timeout
- [ ] Multiple toasts stack properly
- [ ] Toast messages are user-friendly

### Error Handling

- [ ] API errors show toast notifications
- [ ] Network errors are handled gracefully
- [ ] Retry mechanisms work correctly
- [ ] Error states show actionable messages
- [ ] Empty states guide users to take action

---

## 11. Success Criteria

- ✅ All async operations show loading feedback
- ✅ All API errors display toast notifications
- ✅ Loading states prevent duplicate submissions
- ✅ Skeleton screens reduce perceived load time
- ✅ Error messages are clear and actionable
- ✅ Retry mechanisms work for recoverable errors
- ✅ Empty states guide users to next action
- ✅ Consistent UX across all features
- ✅ No silent failures
- ✅ Mobile-friendly loading indicators

---

**Document Owner**: Development Team  
**Created**: February 13, 2026  
**Status**: Ready for Implementation  
**Priority**: Medium-High  
**Dependencies**: 07-error-handling.md (recommended to implement together)
