# Shiprocket Hyperlocal Delivery Integration

This document provides an overview of the Shiprocket integration for the FoundIt app, enabling hyperlocal delivery of lost items.

## Overview

When a finder and owner have coordinated the return of a lost item, the owner can initiate a hyperlocal delivery through Shiprocket. The integration handles:

1. **Serviceability Check** - Verify delivery is possible between addresses
2. **Order Creation** - Create delivery order with Shiprocket
3. **AWB Assignment** - Request rider and get tracking number
4. **Tracking Updates** - Receive status updates via webhooks

## Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         DELIVERY FLOW                                   │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  ChatOptions ──► DeliveryModal ──► checkServiceability ──► Shiprocket  │
│      │                │                                         │       │
│      │                │                                         ▼       │
│      │                └──► confirmAndCreateOrder ◄── couriers + rates   │
│      │                              │                                   │
│      │                              ▼                                   │
│      │                      createOrder() ──► Shiprocket                │
│      │                              │                                   │
│      │                              ▼                                   │
│      │                       assignAWB() ──► Shiprocket                 │
│      │                              │                                   │
│      │                              ▼                                   │
│      │                    Update Returns table                          │
│      │                    Update Chat step                              │
│      │                    Insert system message                         │
│      │                                                                  │
│      └────────────────────────────────────────────────────────────────► │
│                                                                         │
│  WEBHOOK FLOW:                                                          │
│  Shiprocket ──► /api/webhooks/shiprocket ──► Update Returns            │
│                              │               ──► Update Chat step       │
│                              │               ──► Insert message         │
│                              └───────────────────────────────────────►  │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

## File Structure

```
src/
├── services/
│   └── shiprocket.ts           # API wrapper (token, serviceability, order, AWB)
│
├── features/delivery/
│   ├── actions/
│   │   ├── checkServiceability.ts    # Server action for serviceability
│   │   └── confirmAndCreateOrder.ts  # Server action for order creation
│   ├── components/
│   │   └── DeliveryModal.tsx         # Multi-step booking modal
│   ├── db/
│   │   └── delivery.ts               # Database operations
│   ├── schemas/
│   │   └── delivery.ts               # Zod validation schemas
│   └── types/
│       └── delivery.ts               # TypeScript types
│
├── drizzle/schema/
│   ├── ShiprocketTokens.ts     # Token storage table
│   └── Returns.ts              # Updated with AWB fields + index
│
└── app/api/webhooks/
    └── shiprocket/route.ts     # Webhook handler
```

## Environment Variables

Add these to your `.env.local`:

```bash
# Required - Shiprocket API credentials
SHIPROCKET_API_EMAIL=your-email@shiprocket.com
SHIPROCKET_API_PASSWORD=your-password

# Optional - For webhook signature verification
SHIPROCKET_WEBHOOK_SECRET=your-webhook-secret
```

## Shiprocket Dashboard Setup

### 1. Create Account
- Sign up at [shiprocket.in](https://shiprocket.in)
- Complete KYC verification

### 2. Add Pickup Location
- Go to Settings → Pickup Locations
- Add location named **"Default"** (exact name required)
- Enter complete address with PIN code

### 3. Configure Webhook
- Go to Settings → Webhooks
- Add new webhook:
  - **URL**: `https://your-domain.com/api/webhooks/shiprocket`
  - **Events**: All tracking events
- Save and test the webhook

## Usage

### Chat Flow Integration

The delivery modal is automatically triggered when the owner clicks "Initiate Delivery" in the chat options:

```tsx
// In ChatOptions.tsx
if (option.key === "initiate_delivery") {
  setIsDeliveryModalOpen(true);
  return;
}
```

### Manual Integration

```tsx
import { DeliveryModal } from "@/features/delivery/components/DeliveryModal";

<DeliveryModal
  chatSessionId="chat-session-id"
  isOpen={isOpen}
  onOpenChange={setIsOpen}
/>
```

## API Flow

### 1. Check Serviceability

```typescript
const result = await checkDeliveryServiceability(chatSessionId);

// Returns:
{
  success: true,
  data: {
    isServiceable: true,
    couriers: [
      { courier_name: "Shadowfax", rates: 50 },
      { courier_name: "Dunzo", rates: 65 }
    ],
    pickupAddress: { formatted: "...", postalCode: "122001" },
    dropAddress: { formatted: "...", postalCode: "122002" }
  }
}
```

### 2. Create Order

```typescript
const result = await confirmAndCreateDeliveryOrder({
  chatSessionId: "...",
  courierName: "Shadowfax",
  paymentMethod: "COD",
  deliveryRate: 50
});

// Returns:
{
  success: true,
  data: {
    orderId: 123456,
    awbNumber: "AWB123456789",
    courierName: "Shadowfax"
  }
}
```

### 3. Webhook Updates

Shiprocket sends status updates to your webhook:

```json
{
  "shipment_id": "12345",
  "current_status": "delivered",
  "awb": "AWB123456789"
}
```

The webhook handler:
- Updates `Returns.returnStatus`
- Inserts system message in chat
- Updates `ChatSession.currentStep` on completion

## Status Mapping

| Shiprocket Status | Internal Status | Chat Step Update |
|-------------------|-----------------|------------------|
| pickup_pending | delivery_initiated | - |
| pickup_scheduled | delivery_initiated | - |
| out_for_pickup | delivery_initiated | - |
| pickup_complete | in_transit | - |
| in_transit | in_transit | - |
| out_for_delivery | in_transit | - |
| delivered | delivered | → return_completed |
| cancelled | cancelled | → return_cancelled |
| rto | cancelled | → return_cancelled |
| lost | cancelled | → return_cancelled |

## Token Management

- Tokens are valid for **10 days**
- Automatically refreshed **1 minute** before expiry
- Stored in `ShiprocketTokensTable` database
- Double-check locking prevents race conditions

## Error Handling

### Common Errors

| Error | Cause | Solution |
|-------|-------|----------|
| "Credentials not configured" | Missing env vars | Add SHIPROCKET_API_EMAIL and PASSWORD |
| "Delivery is not serviceable" | Out of service area | Verify addresses have valid coordinates |
| "sub_total > 2000" | COD limit exceeded | Use Prepaid for high-value items |
| "Order already exists" | Duplicate creation attempt | Uses idempotency check |

### Debugging

1. Check environment variables are set
2. Verify addresses have lat/long coordinates
3. Check Shiprocket dashboard for order status
4. Review webhook logs in Shiprocket dashboard

## Testing

### Local Testing

1. Set up ngrok or similar for webhook testing
2. Configure webhook URL in Shiprocket to ngrok URL
3. Create test delivery and monitor webhook calls

### Test Coordinates (Delhi NCR)

```
Pickup:  28.6139, 77.2090 (Connaught Place)
Drop:    28.5355, 77.3910 (Noida Sec 62)
```

## Limitations

- **Hyperlocal only**: Same-city deliveries within ~50km
- **COD limit**: Maximum ₹2000 for COD orders
- **Service hours**: Depends on courier partner availability
- **Weight limit**: Typically 5-10kg for hyperlocal

## Support

- Shiprocket Support: support@shiprocket.in
- API Documentation: [apidocs.shiprocket.in](https://apidocs.shiprocket.in)
