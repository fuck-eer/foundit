# Shiprocket Hyperlocal Delivery Integration Plan

**Status**: Planning  
**Created**: January 2, 2026  
**Last Updated**: January 2, 2026

---

## Overview

Integrate Shiprocket's Hyper-Local Shipment API to enable automated delivery coordination when owners initiate item returns. The flow includes serviceability checking, cost calculation, order creation, AWB assignment, and real-time webhook tracking updates.

### Core User Flow

```
Owner at "initiate_delivery" step
    ↓
Click "Initiate Delivery"
    ↓
[MODAL] Check serviceability → Show courier options + cost
    ↓
User confirms → Chat transitions to "confirming_delivery"
    ↓
[BACKEND] Create Shiprocket order + Assign AWB
    ↓
Success → Chat transitions to "return_initiated"
    ↓ (via webhook)
[WEBHOOK] Shiprocket sends tracking updates
    ↓
Update Returns table + Insert system messages in chat

```

---

## Phase 1: Database Schema

### 1.1 New Table: ShiprocketTokens

**File**: `src/drizzle/schema/ShiprocketTokens.ts`

**Purpose**: Store Shiprocket API tokens with expiration tracking for automatic refresh.

```typescript
import { pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { id, createdAt, updatedAt } from "../schemaHelper";

export const ShiprocketTokensTable = pgTable("shiprocket_tokens", {
  id,
  token: text().notNull(),
  companyId: text().notNull(), // From Shiprocket response
  expiresAt: timestamp({ withTimezone: true }).notNull(),
  createdAt,
  updatedAt,
});

// Note: This is a single-row table (only one active token at a time)
// Consider enforcing via application logic or constraint
```

**Update**: Add to barrel export `src/drizzle/schema.ts`:
```typescript
export * from "./schema/ShiprocketTokens";
```

**Migration**: Run `npm run db:generate && npm run db:migrate`

---

### 1.2 Update: Returns Table

**File**: `src/drizzle/schema/Returns.ts`

Currently has these fields ready for Shiprocket:
- ✅ `deliveryServiceName` (text, nullable) — Store "Shiprocket"
- ✅ `deliveryServiceTrackingId` (text, nullable) — Store Shiprocket shipment_id / order_id

Add new field for AWB tracking:

```typescript
// In Returns schema, add:
awbNumber: text(), // Shiprocket AWB number (once assigned)
shiprocketOrderId: text(), // Shiprocket order_id from create order API
shiprocketShipmentId: text(), // Shiprocket shipment_id from create order API
```

**ReturnStatus enum** (already defined, verify):
```
pending → addresses_collected → delivery_initiated → in_transit → delivered → completed
```

---

## Phase 2: Environment Variables

**File**: `src/data/env/server.ts`

Add these variables:

```typescript
export const env = createEnv({
  server: {
    // ... existing vars ...
    SHIPROCKET_API_EMAIL: z.string().min(1).describe("Shiprocket external user email"),
    SHIPROCKET_API_PASSWORD: z.string().min(1).describe("Shiprocket external user password"),
  },
  experimental__runtimeEnv: process.env,
});
```

**.env.local** (example):
```
SHIPROCKET_API_EMAIL=your-external-user@shiprocket.com
SHIPROCKET_API_PASSWORD=your-secure-password
```

---

## Phase 3: Shiprocket Service Layer

### 3.1 Service File: `src/services/shiprocket.ts`

Implements:
- Token management (fetch, check expiry, auto-refresh)
- Wrapper functions for all Shiprocket APIs

```typescript
"use server";

import { env } from "@/data/env/server";
import { db } from "@/drizzle/db";
import { ShiprocketTokensTable } from "@/drizzle/schema";

const SHIPROCKET_API_BASE = "https://apiv2.shiprocket.in/v1/external";
const TOKEN_EXPIRY_BUFFER = 1 * 60 * 1000; // Refresh 1 min before expiry

// ============================================
// TOKEN MANAGEMENT
// ============================================

export interface ShiprocketAuthResponse {
  company_id: number;
  token: string;
  created_at: string;
  email: string;
  first_name: string;
  id: number;
  last_name: string;
}

/**
 * Generate a fresh Shiprocket token
 */
async function generateToken(): Promise<ShiprocketAuthResponse> {
  const response = await fetch(`${SHIPROCKET_API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: env.SHIPROCKET_API_EMAIL,
      password: env.SHIPROCKET_API_PASSWORD,
    }),
  });

  if (!response.ok) {
    throw new Error(`Shiprocket auth failed: ${response.statusText}`);
  }

  const data = (await response.json()) as ShiprocketAuthResponse;
  return data;
}

/**
 * Get valid token, refreshing if necessary
 */
export async function getValidToken(): Promise<string> {
  // Check if token exists and is still valid
  const [existing] = await db.select().from(ShiprocketTokensTable).limit(1);

  if (
    existing &&
    new Date(existing.expiresAt).getTime() > Date.now() + TOKEN_EXPIRY_BUFFER
  ) {
    return existing.token;
  }

  // Generate new token
  const authResponse = await generateToken();
  const expiresAt = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000); // 10 days

  // Store in DB
  if (existing) {
    await db
      .update(ShiprocketTokensTable)
      .set({
        token: authResponse.token,
        companyId: authResponse.company_id.toString(),
        expiresAt,
      })
      .where(/* id matches existing */);
  } else {
    await db.insert(ShiprocketTokensTable).values({
      token: authResponse.token,
      companyId: authResponse.company_id.toString(),
      expiresAt,
    });
  }

  return authResponse.token;
}

// ============================================
// SERVICEABILITY CHECK
// ============================================

export interface ServiceabilityResponse {
  status: boolean;
  data: Array<{
    courier_name: string;
    rates: number;
  }>;
}

/**
 * Check if delivery is serviceable and get rates
 */
export async function checkServiceability({
  pickupLatitude,
  pickupLongitude,
  pickupPostcode,
  deliveryLatitude,
  deliveryLongitude,
  deliveryPostcode,
}: {
  pickupLatitude: number;
  pickupLongitude: number;
  pickupPostcode: string;
  deliveryLatitude: number;
  deliveryLongitude: number;
  deliveryPostcode: string;
}): Promise<ServiceabilityResponse> {
  const token = await getValidToken();

  const params = new URLSearchParams({
    pickup_postcode: pickupPostcode,
    lat_from: pickupLatitude.toString(),
    long_from: pickupLongitude.toString(),
    delivery_postcode: deliveryPostcode,
    lat_to: deliveryLatitude.toString(),
    long_to: deliveryLongitude.toString(),
    is_new_hyperlocal: "1",
  });

  const response = await fetch(
    `${SHIPROCKET_API_BASE}/courier/serviceability?${params}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    throw new Error(
      `Serviceability check failed: ${response.statusText}`
    );
  }

  const data = (await response.json()) as ServiceabilityResponse;
  return data;
}

// ============================================
// CREATE ORDER
// ============================================

export interface CreateOrderResponse {
  order_id: number;
  shipment_id: number;
  status: string;
  status_code: number;
}

export interface CreateOrderPayload {
  orderId: string;
  orderDate: string; // YYYY-MM-DD HH:MM
  pickupLocation: string; // Pickup location name from Shiprocket
  billingCustomerName: string;
  billingLastName?: string;
  billingAddress: string;
  billingAddress2?: string;
  billingCity: string;
  billingPincode: string;
  billingState: string;
  billingCountry: string;
  billingEmail?: string;
  billingPhone: string;
  latitude: number;
  longitude: number;
  shippingIsBilling: boolean;
  paymentMethod: "Prepaid" | "COD";
  subTotal: number;
  orderItems: Array<{
    name: string;
    sku: string;
    units: number;
    selling_price: number;
    hsn?: string;
    category_name: "Electronics" | "Clothes" | "Medicines" | "Food" | "Documents" | "Groceries" | "Others";
  }>;
}

/**
 * Create order in Shiprocket
 */
export async function createOrder(payload: CreateOrderPayload): Promise<CreateOrderResponse> {
  const token = await getValidToken();

  const orderPayload = {
    order_id: payload.orderId,
    order_date: payload.orderDate,
    pickup_location: payload.pickupLocation,
    billing_customer_name: payload.billingCustomerName,
    billing_last_name: payload.billingLastName || "",
    billing_address: payload.billingAddress,
    billing_address_2: payload.billingAddress2 || "",
    billing_city: payload.billingCity,
    billing_pincode: payload.billingPincode,
    billing_state: payload.billingState,
    billing_country: payload.billingCountry,
    billing_email: payload.billingEmail || "",
    billing_phone: payload.billingPhone,
    latitude: payload.latitude,
    longitude: payload.longitude,
    shipping_is_billing: payload.shippingIsBilling,
    order_items: payload.orderItems,
    payment_method: payload.paymentMethod,
    sub_total: payload.subTotal,
    length: 10, // Default: 10 cm
    breadth: 10, // Default: 10 cm
    height: 10, // Default: 10 cm
    weight: 0.5, // Default: 0.5 kg
    shipping_method: "HL", // Hyperlocal
  };

  const response = await fetch(`${SHIPROCKET_API_BASE}/orders/create/adhoc`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(orderPayload),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Create order failed: ${response.statusText} - ${error}`);
  }

  const data = (await response.json()) as CreateOrderResponse;
  return data;
}

// ============================================
// ASSIGN AWB
// ============================================

export interface AssignAWBResponse {
  success: boolean;
  message: string;
}

/**
 * Assign AWB to shipment (request rider)
 */
export async function assignAWB(shipmentId: string): Promise<AssignAWBResponse> {
  const token = await getValidToken();

  const response = await fetch(`${SHIPROCKET_API_BASE}/courier/assign/awb`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      shipment_id: shipmentId,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Assign AWB failed: ${response.statusText} - ${error}`);
  }

  const data = (await response.json()) as AssignAWBResponse;
  return data;
}
```

---

## Phase 4: Chat Flow Updates

### 4.1 Add New Chat Step

**File**: `src/drizzle/schema/ChatSessions.ts`

Update the `ChatSteps` enum:

```typescript
export const ChatSteps = [
  "awaiting_owner_response",
  "owner_rejected",
  "awaiting_founder_address",
  "awaiting_owner_address",
  "initiate_delivery",
  "confirming_delivery",      // ← NEW
  "return_initiated",
  "in_transit",               // ← Optional: for webhook tracking
  "return_completed",
  "return_cancelled",
] as const;
```

### 4.2 Update Flow Config

**File**: `src/features/chatSessions/config/flowTemplates.ts`

Add configuration for new step:

```typescript
export const FLOW_CONFIG: Record<ChatStep, StepConfig> = {
  // ... existing steps ...

  initiate_delivery: {
    systemMessage:
      "Great! Let's arrange the delivery. I'll check the serviceability and show you the charges.",
    options: [
      {
        key: "check_serviceability",
        label: "Check Delivery Cost",
        variant: "primary",
        targetRole: "owner",
        nextStep: "confirming_delivery",
        requiresPayload: "none",
      },
      {
        key: "cancel_delivery",
        label: "Cancel Delivery",
        variant: "outline",
        targetRole: "owner",
        nextStep: "return_cancelled",
        requiresPayload: "none",
      },
    ],
  },

  confirming_delivery: {
    systemMessage:
      "Checking delivery options... Please wait while we fetch available couriers.",
    options: [], // Options are shown in modal, not here
  },

  return_initiated: {
    systemMessage:
      "Delivery has been initiated! Your tracking details will be sent to both parties.",
    options: [
      {
        key: "track_delivery",
        label: "Track Delivery",
        variant: "primary",
        targetRole: "owner", // Both can see
        nextStep: "in_transit",
        requiresPayload: "none",
      },
    ],
  },

  // ... rest of steps ...
};
```

---

## Phase 5: Feature Implementation

### 5.1 New Feature: `src/features/delivery/`

Directory structure:
```
src/features/delivery/
├── actions/
│   ├── checkServiceability.ts    # Call Shiprocket API
│   └── confirmAndCreateOrder.ts  # Create order + assign AWB
├── components/
│   └── DeliveryModal.tsx         # Modal with cost + confirm
├── db/
│   ├── cache.ts                  # Cache tag helpers
│   └── delivery.ts               # Update Returns table
├── schemas/
│   └── delivery.ts               # Validation schemas
└── types/
    └── delivery.ts               # TypeScript types
```

### 5.2 Action: Check Serviceability

**File**: `src/features/delivery/actions/checkServiceability.ts`

```typescript
"use server";

import { getCurrentUser } from "@/services/clerk";
import { checkServiceability } from "@/services/shiprocket";
import { db } from "@/drizzle/db";
import { ReturnsTable } from "@/drizzle/schema";
import { eq } from "drizzle-orm";

export interface ServiceabilityCheckResult {
  success: boolean;
  error?: string;
  data?: {
    couriers: Array<{
      name: string;
      rate: number;
    }>;
    pickupAddress: string;
    dropAddress: string;
    estimatedTime?: string;
  };
}

export async function checkDeliveryServiceability(
  chatSessionId: string
): Promise<ServiceabilityCheckResult> {
  try {
    const userData = await getCurrentUser();
    if (!userData.userId) return userData.redirectToSignIn();

    // Get Return record with addresses
    const returnRecord = await db.query.ReturnsTable.findFirst({
      where: eq(ReturnsTable.chatSessionId, chatSessionId),
      with: {
        pickupAddress: true,
        dropAddress: true,
      },
    });

    if (!returnRecord?.pickupAddress || !returnRecord?.dropAddress) {
      return {
        success: false,
        error: "Pickup or drop address not found",
      };
    }

    // Validate addresses have coordinates
    if (
      !returnRecord.pickupAddress.latitude ||
      !returnRecord.pickupAddress.longitude ||
      !returnRecord.dropAddress.latitude ||
      !returnRecord.dropAddress.longitude
    ) {
      return {
        success: false,
        error: "Addresses must have GPS coordinates",
      };
    }

    // Call Shiprocket
    const serviceabilityResponse = await checkServiceability({
      pickupLatitude: parseFloat(returnRecord.pickupAddress.latitude.toString()),
      pickupLongitude: parseFloat(returnRecord.pickupAddress.longitude.toString()),
      pickupPostcode: returnRecord.pickupAddress.postalCode,
      deliveryLatitude: parseFloat(returnRecord.dropAddress.latitude.toString()),
      deliveryLongitude: parseFloat(returnRecord.dropAddress.longitude.toString()),
      deliveryPostcode: returnRecord.dropAddress.postalCode,
    });

    if (!serviceabilityResponse.status || !serviceabilityResponse.data?.length) {
      return {
        success: false,
        error: "Delivery is not serviceable in this area",
      };
    }

    return {
      success: true,
      data: {
        couriers: serviceabilityResponse.data.map((c) => ({
          name: c.courier_name,
          rate: c.rates,
        })),
        pickupAddress: returnRecord.pickupAddress.formattedAddress || 
          `${returnRecord.pickupAddress.addressLine1}, ${returnRecord.pickupAddress.city}`,
        dropAddress: returnRecord.dropAddress.formattedAddress ||
          `${returnRecord.dropAddress.addressLine1}, ${returnRecord.dropAddress.city}`,
      },
    };
  } catch (e) {
    const errorMessage = e instanceof Error ? e.message : "Serviceability check failed";
    return {
      success: false,
      error: errorMessage,
    };
  }
}
```

### 5.3 Action: Confirm & Create Order

**File**: `src/features/delivery/actions/confirmAndCreateOrder.ts`

```typescript
"use server";

import { getCurrentUser } from "@/services/clerk";
import { createOrder, assignAWB } from "@/services/shiprocket";
import { db } from "@/drizzle/db";
import { ReturnsTable, ChatSessionsTable } from "@/drizzle/schema";
import { eq } from "drizzle-orm";
import { revalidateTag } from "next/cache";
import { selectChatOption } from "@/features/chatSessions/actions/selectOption";

export interface ConfirmDeliveryResult {
  success: boolean;
  error?: string;
  trackingId?: string;
}

export async function confirmAndCreateDeliveryOrder(
  chatSessionId: string
): Promise<ConfirmDeliveryResult> {
  try {
    const userData = await getCurrentUser({ allData: true });
    if (!userData.userId || !userData.user) {
      return userData.redirectToSignIn();
    }

    // Get Return with all details
    const returnRecord = await db.query.ReturnsTable.findFirst({
      where: eq(ReturnsTable.chatSessionId, chatSessionId),
      with: {
        pickupAddress: true,
        dropAddress: true,
        owner: true,
        founder: true,
      },
    });

    if (!returnRecord) {
      return { success: false, error: "Return record not found" };
    }

    // Get chat session for order context
    const chatSession = await db.query.ChatSessionsTable.findFirst({
      where: eq(ChatSessionsTable.id, chatSessionId),
    });

    if (!chatSession) {
      return { success: false, error: "Chat session not found" };
    }

    // Prepare order payload
    const orderId = `FI-${returnRecord.id.slice(0, 8)}-${Date.now()}`;
    const orderDate = new Date().toISOString().slice(0, 16).replace("T", " ");

    const orderPayload = {
      orderId,
      orderDate,
      pickupLocation: "Default Pickup", // TODO: Use configured pickup location
      billingCustomerName: returnRecord.founder?.username || "Finder",
      billingAddress: returnRecord.pickupAddress?.addressLine1 || "",
      billingCity: returnRecord.pickupAddress?.city || "",
      billingPincode: returnRecord.pickupAddress?.postalCode || "",
      billingState: returnRecord.pickupAddress?.state || "",
      billingCountry: returnRecord.pickupAddress?.country || "India",
      billingPhone: returnRecord.founder?.phoneNo || "+91",
      latitude: parseFloat(returnRecord.dropAddress?.latitude?.toString() || "0"),
      longitude: parseFloat(returnRecord.dropAddress?.longitude?.toString() || "0"),
      shippingIsBilling: false,
      paymentMethod: "COD" as const,
      subTotal: 0, // Will be updated after getting rate
      orderItems: [
        {
          name: "Lost & Found Item",
          sku: returnRecord.id.slice(0, 8),
          units: 1,
          selling_price: 0,
          category_name: "Others" as const,
        },
      ],
    };

    // Create order in Shiprocket
    const orderResponse = await createOrder(orderPayload);

    if (!orderResponse.shipment_id) {
      return {
        success: false,
        error: "Failed to create order: no shipment ID",
      };
    }

    // Assign AWB (request rider)
    const awbResponse = await assignAWB(orderResponse.shipment_id.toString());

    if (!awbResponse.success) {
      return {
        success: false,
        error: "Failed to assign AWB: " + awbResponse.message,
      };
    }

    // Update Returns table
    await db
      .update(ReturnsTable)
      .set({
        deliveryServiceName: "Shiprocket",
        deliveryServiceTrackingId: orderResponse.shipment_id.toString(),
        shiprocketOrderId: orderResponse.order_id.toString(),
        shiprocketShipmentId: orderResponse.shipment_id.toString(),
        returnStatus: "delivery_initiated",
      })
      .where(eq(ReturnsTable.id, returnRecord.id));

    // Transition chat to return_initiated
    await selectChatOption(chatSessionId, "delivery_confirmed");

    // Invalidate caches
    revalidateTag(`chat:${chatSessionId}`);
    revalidateTag(`return:${returnRecord.id}`);

    return {
      success: true,
      trackingId: orderResponse.shipment_id.toString(),
    };
  } catch (e) {
    const errorMessage = e instanceof Error ? e.message : "Order creation failed";
    return {
      success: false,
      error: errorMessage,
    };
  }
}
```

### 5.4 Component: Delivery Modal

**File**: `src/features/delivery/components/DeliveryModal.tsx`

```typescript
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/button";
import { Loader } from "@solar-icons/react/linear";

import { checkDeliveryServiceability } from "../actions/checkServiceability";
import { confirmAndCreateDeliveryOrder } from "../actions/confirmAndCreateOrder";

interface DeliveryModalProps {
  chatSessionId: string;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

interface CourierOption {
  name: string;
  rate: number;
}

export function DeliveryModal({
  chatSessionId,
  isOpen,
  onOpenChange,
}: DeliveryModalProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [step, setStep] = useState<"loading" | "options" | "confirming">("loading");
  const [couriers, setCouriers] = useState<CourierOption[]>([]);
  const [selectedCourier, setSelectedCourier] = useState<CourierOption | null>(null);
  const [pickupAddress, setPickupAddress] = useState("");
  const [dropAddress, setDropAddress] = useState("");

  const handleOpenChange = (open: boolean) => {
    if (open) {
      checkServiceability();
    }
    onOpenChange(open);
  };

  const checkServiceability = () => {
    setStep("loading");
    startTransition(async () => {
      const result = await checkDeliveryServiceability(chatSessionId);

      if (!result.success) {
        toast.error(result.error || "Failed to check serviceability");
        onOpenChange(false);
        return;
      }

      setCouriers(result.data?.couriers || []);
      setPickupAddress(result.data?.pickupAddress || "");
      setDropAddress(result.data?.dropAddress || "");
      setStep("options");
    });
  };

  const handleConfirm = () => {
    if (!selectedCourier) {
      toast.error("Please select a courier");
      return;
    }

    setStep("confirming");
    startTransition(async () => {
      const result = await confirmAndCreateDeliveryOrder(chatSessionId);

      if (!result.success) {
        toast.error(result.error || "Failed to create order");
        setStep("options");
        return;
      }

      toast.success(
        `Delivery initiated! Tracking ID: ${result.trackingId}`
      );
      onOpenChange(false);
      router.refresh();
    });
  };

  return (
    <Modal
      title="Initiate Delivery"
      description="Select a courier and confirm delivery details"
      isOpen={isOpen}
      onOpenChange={handleOpenChange}
      withoutFooter
    >
      <div className="space-y-4">
        {step === "loading" && (
          <div className="flex justify-center py-8">
            <Loader className="animate-spin h-8 w-8 text-primary" />
          </div>
        )}

        {step === "options" && (
          <>
            <div className="space-y-2 text-sm">
              <div>
                <span className="font-semibold">From:</span> {pickupAddress}
              </div>
              <div>
                <span className="font-semibold">To:</span> {dropAddress}
              </div>
            </div>

            <div className="space-y-2 border-t pt-4">
              <p className="font-semibold">Available Couriers:</p>
              {couriers.map((courier) => (
                <button
                  key={courier.name}
                  onClick={() => setSelectedCourier(courier)}
                  className={`w-full p-3 rounded border text-left transition ${
                    selectedCourier?.name === courier.name
                      ? "border-primary bg-primary/10"
                      : "border-muted hover:border-muted-foreground"
                  }`}
                >
                  <div className="font-medium">{courier.name}</div>
                  <div className="text-sm text-muted-foreground">
                    ₹{courier.rate.toFixed(2)}
                  </div>
                </button>
              ))}
            </div>

            <div className="flex gap-2 border-t pt-4">
              <Button
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button
                onClick={handleConfirm}
                disabled={!selectedCourier || isPending}
                className="flex-1"
              >
                {isPending ? "Processing..." : `Confirm ₹${selectedCourier?.rate.toFixed(2)}`}
              </Button>
            </div>
          </>
        )}

        {step === "confirming" && (
          <div className="flex justify-center py-8">
            <div className="text-center">
              <Loader className="animate-spin h-8 w-8 text-primary mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">
                Creating delivery order...
              </p>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
```

---

## Phase 6: Webhook Handler

**File**: `src/app/api/webhooks/shiprocket/route.ts`

```typescript
import { headers } from "next/headers";
import { db } from "@/drizzle/db";
import { ReturnsTable, MessageTable } from "@/drizzle/schema";
import { eq } from "drizzle-orm";
import { revalidateTag } from "next/cache";

const WEBHOOK_SECRET = process.env.SHIPROCKET_WEBHOOK_SECRET || "";

// Webhook status mapping
const STATUS_MAP: Record<string, string> = {
  "pickup_pending": "pending",
  "processing": "delivery_initiated",
  "searching_for_rider": "delivery_initiated",
  "assigned": "in_transit",
  "on_the_way": "in_transit",
  "reached_for_pickup": "in_transit",
  "picked_up": "in_transit",
  "on_the_way_to_drop": "in_transit",
  "reached_for_drop": "in_transit",
  "delivered": "delivered",
  "cancelled": "return_cancelled",
  "rto": "return_cancelled",
};

const STATUS_MESSAGES: Record<string, string> = {
  "processing": "📦 Your delivery is being processed",
  "assigned": "🚴 Rider assigned to your delivery",
  "picked_up": "📦 Item picked up from sender",
  "on_the_way_to_drop": "🚗 Item on the way to you",
  "reached_for_drop": "📍 Rider has reached your location",
  "delivered": "✅ Item delivered successfully!",
  "cancelled": "❌ Delivery cancelled",
};

export async function POST(req: Request) {
  try {
    const headerPayload = await headers();
    const signature = headerPayload.get("x-shiprocket-signature");

    // TODO: Implement signature verification if Shiprocket provides it
    // For now, verify webhook secret if needed
    // if (signature !== WEBHOOK_SECRET) {
    //   return new Response("Invalid signature", { status: 401 });
    // }

    const body = await req.json();

    // Parse webhook payload
    const {
      shipment_id,
      order_id,
      tracking_status,
      tracking_data,
    } = body;

    if (!shipment_id) {
      return new Response("Missing shipment_id", { status: 400 });
    }

    // Find Return record by shiprocket shipment ID
    const returnRecord = await db.query.ReturnsTable.findFirst({
      where: eq(ReturnsTable.shiprocketShipmentId, shipment_id.toString()),
      with: {
        chatSession: true,
      },
    });

    if (!returnRecord?.chatSession) {
      return new Response("Return not found", { status: 404 });
    }

    // Map status
    const newStatus = STATUS_MAP[tracking_status] || tracking_status;
    const messageText = STATUS_MESSAGES[tracking_status] || `Status: ${tracking_status}`;

    // Update Returns table
    if (newStatus && newStatus !== returnRecord.returnStatus) {
      await db
        .update(ReturnsTable)
        .set({ returnStatus: newStatus as any })
        .where(eq(ReturnsTable.id, returnRecord.id));
    }

    // Insert system message in chat
    await db.insert(MessageTable).values({
      chatSessionId: returnRecord.chatSessionId,
      senderId: returnRecord.ownerId, // System message
      messageText,
      messageType: "system",
      actionType: "delivery_update",
      actionPayload: { status: tracking_status, trackingData: tracking_data },
    });

    // Invalidate cache
    revalidateTag(`chat:${returnRecord.chatSessionId}`);
    revalidateTag(`return:${returnRecord.id}`);

    return new Response(JSON.stringify({ success: true }), { status: 200 });
  } catch (e) {
    const error = e instanceof Error ? e.message : "Webhook processing failed";
    console.error("Shiprocket webhook error:", error);
    return new Response(JSON.stringify({ error }), { status: 500 });
  }
}
```

---

## Phase 7: Chat Integration

### 7.1 Update selectChatOption Action

**File**: `src/features/chatSessions/actions/selectOption.ts`

Modify to handle new "check_serviceability" and "delivery_confirmed" options:

```typescript
case "check_serviceability": {
  // Trigger modal in client component
  // Modal will handle the full flow
  break;
}

case "delivery_confirmed": {
  // Transition to return_initiated
  await updateChatSession(chatSessionId, {
    currentStep: "return_initiated",
    status: "active",
  });
  break;
}
```

### 7.2 Update Chat Page

**File**: `src/app/chats/[chatId]/page.tsx`

Add modal trigger in the options area when step is "initiate_delivery":

```typescript
import { DeliveryModal } from "@/features/delivery/components/DeliveryModal";

// Inside chat component:
const [isDeliveryModalOpen, setIsDeliveryModalOpen] = useState(false);

// In render:
{currentStep === "initiate_delivery" && (
  <>
    <ChatOptions
      chatSessionId={chatId}
      currentStep={currentStep}
      userRole={userRole}
    />
    <DeliveryModal
      chatSessionId={chatId}
      isOpen={isDeliveryModalOpen}
      onOpenChange={setIsDeliveryModalOpen}
    />
  </>
)}
```

---

## Phase 8: Error Handling & Edge Cases

| Scenario | Handling |
|----------|----------|
| Serviceability check fails | Show error in modal, allow retry or cancel |
| Order creation fails | Log error, stay in `confirming_delivery`, show retry option |
| AWB assignment fails | Attempt to cancel order if possible, notify user |
| Address missing coordinates | Prevent reaching `initiate_delivery` step |
| Webhook signature invalid | Log & reject (implement later) |
| Token expired during operation | Auto-refresh and retry request |

---

## Implementation Checklist

### Phase 1: Database
- [ ] Create `ShiprocketTokens` table
- [ ] Update `Returns` table schema (add AWB fields)
- [ ] Run migrations
- [ ] Update barrel exports

### Phase 2: Environment
- [ ] Add `SHIPROCKET_API_EMAIL` and `SHIPROCKET_API_PASSWORD` to env schema
- [ ] Add to `.env.local` (local dev)

### Phase 3: Service Layer
- [ ] Create `src/services/shiprocket.ts`
- [ ] Implement token management
- [ ] Implement serviceability check
- [ ] Implement order creation
- [ ] Implement AWB assignment
- [ ] Test all functions with Shiprocket sandbox

### Phase 4: Chat Flow
- [ ] Update `ChatSessions` schema with new steps
- [ ] Update `FLOW_CONFIG`
- [ ] Verify state transitions

### Phase 5: Feature Implementation
- [ ] Create `src/features/delivery/` structure
- [ ] Implement `checkServiceability` action
- [ ] Implement `confirmAndCreateOrder` action
- [ ] Build `DeliveryModal` component
- [ ] Integrate modal into chat page
- [ ] Update `selectChatOption` action

### Phase 6: Webhooks
- [ ] Create webhook handler
- [ ] Test webhook payload format
- [ ] Verify database updates
- [ ] Verify chat message insertions

### Phase 7: Testing
- [ ] End-to-end flow test
- [ ] Error scenario tests
- [ ] Webhook delivery tests
- [ ] Token refresh scenarios

### Phase 8: Deployment
- [ ] Add env vars to production
- [ ] Configure Shiprocket webhook URL
- [ ] Monitor first deliveries
- [ ] Set up error logging/alerts

---

## API Response Examples

### Serviceability Response
```json
{
  "status": true,
  "data": [
    {
      "courier_name": "Ecom Express",
      "rates": 49.00
    },
    {
      "courier_name": "Dunzo",
      "rates": 55.00
    }
  ]
}
```

### Create Order Response
```json
{
  "order_id": 16161616,
  "shipment_id": 16090281,
  "status": "NEW",
  "status_code": 1
}
```

### Webhook Event
```json
{
  "shipment_id": "16090281",
  "order_id": "224-447",
  "tracking_status": "picked_up",
  "tracking_data": {
    "current_location": "Bangalore",
    "estimated_delivery": "2026-01-03"
  }
}
```

---

## Future Enhancements

1. **Billing Integration**: Capture actual delivery cost and store in `Billings` table
2. **Real-time Tracking Map**: Show live rider location on map
3. **Proof of Delivery**: Store POD images from Shiprocket
4. **Rating System**: Allow users to rate delivery experience
5. **Pickup Location Management**: Let company configure multiple pickup locations
6. **Surge Pricing**: Pass surge fees (rain, festive) to billing
7. **Insurance Options**: Allow users to opt for delivery insurance
8. **Custom OTPs**: Support drop/pickup OTPs for verification

---

**End of Plan**
