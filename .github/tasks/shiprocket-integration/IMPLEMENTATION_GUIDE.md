# Shiprocket Integration - Implementation Guide

Quick reference for implementation order and key files to modify.

> ✅ **STATUS: IMPLEMENTATION COMPLETE** (January 2, 2026)
> 
> All code implementation is complete. Pending: environment variable configuration and Shiprocket dashboard setup.

---

## Quick Start Order

### Week 1: Foundation ✅

1. **Database Schema** ✅
   - [x] Create [src/drizzle/schema/ShiprocketTokens.ts](../../src/drizzle/schema/ShiprocketTokens.ts)
   - [x] Update [src/drizzle/schema/Returns.ts](../../src/drizzle/schema/Returns.ts) - add `awbNumber`, `shiprocketOrderId`, `shiprocketShipmentId`, added index
   - [x] Update [src/drizzle/schema.ts](../../src/drizzle/schema.ts) - add `export * from "./schema/ShiprocketTokens"`
   - [x] Run migrations: `npm run db:push`

2. **Environment Variables** ✅
   - [x] Update [src/data/env/server.ts](../../src/data/env/server.ts) - add Shiprocket credentials (optional schema for migrations)
   - [ ] Add to `.env.local` for local testing ⚠️ **USER ACTION REQUIRED**

3. **Service Layer** ✅
   - [x] Create [src/services/shiprocket.ts](../../src/services/shiprocket.ts) - all API wrappers with token lock pattern
   - [ ] Test token management locally ⚠️ **AFTER ENV VARS**
   - [ ] Test serviceability check with test coordinates ⚠️ **AFTER ENV VARS**

### Week 2: Chat Flow ✅

4. **Schema Updates** ✅
   - [x] Update [src/drizzle/schema/ChatSessions.ts](../../src/drizzle/schema/ChatSessions.ts) - add "confirming_delivery" step
   - [x] Update [src/features/chatSessions/config/flowTemplates.ts](../../src/features/chatSessions/config/flowTemplates.ts) - add config for new steps

5. **Feature Structure** ✅
   - [x] Create directory: `src/features/delivery/`
   - [x] Create subdirectories: `actions/`, `components/`, `db/`, `schemas/`, `types/`

### Week 3: Implementation ✅

6. **Server Actions** ✅
   - [x] Create [src/features/delivery/actions/checkServiceability.ts](../../src/features/delivery/actions/checkServiceability.ts)
   - [x] Create [src/features/delivery/actions/confirmAndCreateOrder.ts](../../src/features/delivery/actions/confirmAndCreateOrder.ts)

7. **Components** ✅
   - [x] Create [src/features/delivery/components/DeliveryModal.tsx](../../src/features/delivery/components/DeliveryModal.tsx)
   - [x] Integrate into [src/features/chatSessions/components/ChatOptions.tsx](../../src/features/chatSessions/components/ChatOptions.tsx)

8. **Integration** ✅
   - [x] Update [src/features/chatSessions/config/flowTemplates.ts](../../src/features/chatSessions/config/flowTemplates.ts) - handle new options
   - [x] Update ChatOptions to show DeliveryModal on "initiate_delivery"

### Week 4: Webhooks & Testing ✅

9. **Webhooks** ✅
   - [x] Create [src/app/api/webhooks/shiprocket/route.ts](../../src/app/api/webhooks/shiprocket/route.ts)
   - [ ] Configure webhook URL in Shiprocket dashboard ⚠️ **USER ACTION REQUIRED**
   - [ ] Test webhook payload handling ⚠️ **AFTER DASHBOARD SETUP**

10. **Testing & Deployment** (Pending)
    - [ ] E2E flow testing
    - [ ] Error scenario testing
    - [ ] Deploy to staging
    - [ ] Deploy to production

---

## File Dependencies Map

```
Database Changes
├── ShiprocketTokens.ts
├── Returns.ts (add fields)
└── ChatSessions.ts (add step)
    └── flowTemplates.ts (add config)

Services
└── shiprocket.ts (all API calls)
    ├── getValidToken()
    ├── checkServiceability()
    ├── createOrder()
    └── assignAWB()

Features
└── delivery/
    ├── actions/
    │   ├── checkServiceability.ts (calls service)
    │   └── confirmAndCreateOrder.ts (calls service)
    ├── components/
    │   └── DeliveryModal.tsx (uses actions)
    └── Chat Integration
        ├── selectOption.ts (updated)
        └── [chatId]/page.tsx (added modal)

Webhooks
└── api/webhooks/shiprocket/route.ts (updates DB)
```

---

## Common Patterns

### Pattern 1: Call Shiprocket Service

```typescript
"use server";

import { checkServiceability } from "@/services/shiprocket";

try {
  const result = await checkServiceability({
    pickupLatitude: 28.5,
    pickupLongitude: 77.0,
    pickupPostcode: "122001",
    deliveryLatitude: 28.4,
    deliveryLongitude: 77.1,
    deliveryPostcode: "122002",
  });

  return { success: true, data: result };
} catch (e) {
  return { success: false, error: e.message };
}
```

### Pattern 2: Update Returns Table

```typescript
import { db } from "@/drizzle/db";
import { ReturnsTable } from "@/drizzle/schema";
import { eq } from "drizzle-orm";

await db
  .update(ReturnsTable)
  .set({
    deliveryServiceName: "Shiprocket",
    deliveryServiceTrackingId: shipmentId,
    shiprocketOrderId: orderId,
    shiprocketShipmentId: shipmentId,
    returnStatus: "delivery_initiated",
  })
  .where(eq(ReturnsTable.id, returnId));
```

### Pattern 3: Insert System Message

```typescript
import { db } from "@/drizzle/db";
import { MessageTable } from "@/drizzle/schema";

await db.insert(MessageTable).values({
  chatSessionId: chatId,
  senderId: userId,
  messageText: "✅ Item delivered successfully!",
  messageType: "system",
  actionType: "delivery_update",
  actionPayload: { status: "delivered" },
});
```

### Pattern 4: Handle Errors Gracefully

```typescript
try {
  const result = await someShiprocketCall();
  return { success: true, data: result };
} catch (e) {
  const errorMessage = e instanceof Error ? e.message : "Unknown error";
  console.error("Operation failed:", errorMessage);
  return { success: false, error: errorMessage };
}
```

---

## Testing Checklist

### Unit Tests

- [ ] `getValidToken()` - refresh when expired
- [ ] `checkServiceability()` - valid response format
- [ ] `createOrder()` - order created with correct payload
- [ ] `assignAWB()` - AWB assigned successfully

### Integration Tests

- [ ] Serviceability action - returns formatted data
- [ ] Order creation action - updates DB correctly
- [ ] Modal workflow - shows couriers, selects, confirms
- [ ] Webhook handler - updates Returns & inserts message

### E2E Tests

- [ ] Full delivery flow: serviceability → confirm → webhook
- [ ] Error scenarios: no serviceability, API failures
- [ ] Token refresh: token expires mid-operation
- [ ] Multiple deliveries: concurrent order creation

### Manual Testing

- [ ] Create test delivery with real coordinates
- [ ] Verify Shiprocket order created
- [ ] Check tracking ID in DB
- [ ] Verify system messages in chat
- [ ] Test webhook payload processing

---

## Deployment Checklist

### Pre-Production

- [ ] Add Shiprocket credentials to `.env`
- [ ] Verify webhook URL (must be public)
- [ ] Test token refresh logic
- [ ] Load test: multiple concurrent deliveries
- [ ] Verify error handling & logging

### Post-Deployment

- [ ] Monitor first 10 deliveries
- [ ] Check webhook delivery success rate
- [ ] Verify token auto-refresh working
- [ ] Set up alerts for API failures
- [ ] Monitor database performance (new tables)

---

## Troubleshooting

### Token Issues

```typescript
// If token expires mid-operation:
// 1. getValidToken() checks expiry
// 2. Automatically refreshes if needed
// 3. Retries operation with new token
```

### Serviceability Issues

```
Error: "Delivery is not serviceable in this area"
Fix: Verify addresses have valid lat/long
     Verify coordinates are within Shiprocket service zone
```

### Order Creation Issues

```
Error: "sub_total would not be greater than Rs. 2000"
Fix: For COD, ensure sub_total ≤ 2000
     Use Prepaid for higher amounts (if supported)
```

### Webhook Issues

```
Error: Webhook not received
Fix: 1. Verify URL is publicly accessible
     2. Check Shiprocket webhook settings
     3. Review API logs for delivery failures
     4. Verify signature validation (if implemented)
```

---

## Environment Variables Reference

```bash
# Required for Shiprocket API
SHIPROCKET_API_EMAIL=external-user@shiprocket.com
SHIPROCKET_API_PASSWORD=secure-password-here

# Optional for webhook verification
SHIPROCKET_WEBHOOK_SECRET=webhook-secret-key
```

---

## Key Files Summary

| File | Purpose |
|------|---------|
| [src/services/shiprocket.ts](../../src/services/shiprocket.ts) | All Shiprocket API calls |
| [src/features/delivery/actions/checkServiceability.ts](../../src/features/delivery/actions/checkServiceability.ts) | Server action for serviceability |
| [src/features/delivery/actions/confirmAndCreateOrder.ts](../../src/features/delivery/actions/confirmAndCreateOrder.ts) | Server action for order creation |
| [src/features/delivery/components/DeliveryModal.tsx](../../src/features/delivery/components/DeliveryModal.tsx) | UI modal for delivery confirmation |
| [src/app/api/webhooks/shiprocket/route.ts](../../src/app/api/webhooks/shiprocket/route.ts) | Webhook handler for tracking updates |

---

## Next Steps

1. Start with Phase 1 (database) - lowest risk
2. Test service layer thoroughly with sandbox
3. Build UI components incrementally
4. Test full flow in staging before production
5. Monitor closely after production deployment

