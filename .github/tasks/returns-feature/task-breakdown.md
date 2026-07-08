# Returns Feature - Task Breakdown

## Overview

Implementation plan for the Returns feature with progressive data capture.

---

## Task Checklist

### 1. Schema Updates

- [x] **Task 1.1**: Update `ReturnsTable` schema
  - Add `returnStatusEnum` with proper states
  - Make `deliveryServiceName` nullable
  - Make `deliveryServiceTrackingId` nullable
  - Keep `billingId` nullable (already is)
- [x] **Task 1.2**: Generate and apply migration
  - Run `npm run db:generate`
  - Run `npm run db:push`

---

### 2. Feature Structure Setup

- [x] **Task 2.1**: Create `src/features/returns/db/cache.ts`

  - `getReturnGlobalTag()`
  - `getReturnIdTag(id)`
  - `getReturnChatSessionTag(chatSessionId)`
  - `getReturnOwnerTag(ownerId)`
  - `getReturnFounderTag(founderId)`
  - `revalidateReturnCache()`

- [x] **Task 2.2**: Create `src/features/returns/db/returns.ts`
  - `createReturn(data)` - Insert new return record
  - `updateReturn(id, data)` - Update return record
  - `getReturnByChatSessionId(chatSessionId)` - Fetch by chat session
  - `updateReturnPickupAddress(chatSessionId, addressId)`
  - `updateReturnDropAddress(chatSessionId, addressId)`

---

### 3. Integration with Chat Flow

- [x] **Task 3.1**: Update `selectChatOption` action

  - Import return db functions
  - When transitioning to `awaiting_founder_address`:
    - Get qrCodeId from token relation
    - Create return record with base data
    - Set status to "pending"

- [x] **Task 3.2**: Update `selectAddress` action
  - When founder selects address: update `pickupAddressId`
  - When owner selects address: update `dropAddressId`
  - After owner address: update status to "addresses_collected"

---

## File Changes Summary

| File                                                | Action | Description                         |
| --------------------------------------------------- | ------ | ----------------------------------- |
| `src/drizzle/schema/Returns.ts`                     | MODIFY | Add enum, make fields nullable      |
| `src/features/returns/db/cache.ts`                  | CREATE | Cache tag helpers                   |
| `src/features/returns/db/returns.ts`                | CREATE | CRUD operations                     |
| `src/features/chatSessions/actions/selectOption.ts` | MODIFY | Integrate return creation & updates |

---

## Implementation Order

```
1. Schema Updates (Task 1.1, 1.2)
       ↓
2. Feature Structure (Task 2.1, 2.2)
       ↓
3. Integration (Task 3.1, 3.2)
       ↓
4. Testing & Verification
```

---

## Technical Approach

### Schema Changes

```typescript
// New enum
export const ReturnStatuses = [
  "pending",
  "addresses_collected",
  "delivery_initiated",
  "in_transit",
  "delivered",
  "completed",
  "cancelled"
] as const;
export type ReturnStatus = (typeof ReturnStatuses)[number];
export const returnStatusEnum = pgEnum("return_status", ReturnStatuses);

// Updated fields
deliveryServiceName: text(), // Remove .notNull()
deliveryServiceTrackingId: text(), // Remove .notNull()
returnStatus: returnStatusEnum().default("pending").notNull(),
```

### Return Creation Logic

```typescript
// In selectChatOption when nextStep === "awaiting_founder_address"
const token = await getTokenWithQrCode(chatSession.tokenId);
await createReturn({
	chatSessionId,
	ownerId: chatSession.ownerId,
	founderId: chatSession.founderId,
	qrCodeId: token.qrCode,
	returnStatus: "pending",
});
```

### Address Update Logic

```typescript
// In selectAddress
if (currentStep === "awaiting_founder_address") {
	await updateReturnPickupAddress(chatSessionId, addressId);
}
if (currentStep === "awaiting_owner_address") {
	await updateReturnDropAddress(chatSessionId, addressId);
	// Also update status to addresses_collected
}
```

---

## Complexity Estimate

| Task           | Complexity | Est. Time   |
| -------------- | ---------- | ----------- |
| Schema Updates | Low        | 5 min       |
| Migration      | Low        | 2 min       |
| Cache Setup    | Low        | 5 min       |
| DB Operations  | Medium     | 10 min      |
| Integration    | Medium     | 15 min      |
| **Total**      |            | **~37 min** |

---

## Dependencies

- Requires token to have qrCode relation (already exists)
- Requires chatSession to have tokenId (already exists)
- No external dependencies

---

## Risks & Mitigations

| Risk                      | Mitigation                      |
| ------------------------- | ------------------------------- |
| Migration conflicts       | Test in dev first, backup DB    |
| Missing qrCodeId          | Add null check, fail gracefully |
| Cache invalidation issues | Test cache flow manually        |
