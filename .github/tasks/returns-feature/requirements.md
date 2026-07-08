# Returns Feature - Requirements Document

## Overview

Implement the Returns feature to track the item return lifecycle from chat acceptance through delivery completion.

---

## Functional Requirements

### FR-1: Return Record Creation

- **Trigger**: When owner accepts the chat (transition to `awaiting_founder_address` step)
- **Initial Data Captured**:
  - `chatSessionId` - Link to the active chat session
  - `ownerId` - The item owner's user ID
  - `founderId` - The finder's user ID
  - `qrCodeId` - The QR code that was scanned
  - `returnStatus` - Set to `pending`
- **Not captured initially**: Addresses, delivery info, billing (filled progressively)

### FR-2: Progressive Address Capture

- **Founder selects pickup address** (`awaiting_founder_address` → `awaiting_owner_address`):
  - Update return record with `pickupAddressId`
- **Owner selects delivery address** (`awaiting_owner_address` → `initiate_delivery`):
  - Update return record with `dropAddressId`

### FR-3: Return Status Lifecycle

States the return record goes through:

```
pending → addresses_collected → delivery_initiated → in_transit → delivered → completed
                                      ↓
                                 cancelled (at any point before completed)
```

### FR-4: Delivery Initiation (Future - Out of Scope)

- When owner clicks "Initiate Delivery":
  - Call 3rd party delivery service API
  - Get tracking ID and delivery cost
  - Create billing record
  - Update return record with `deliveryServiceName`, `deliveryServiceTrackingId`, `billingId`
  - Update `returnStatus` to `delivery_initiated`

---

## Non-Functional Requirements

### NFR-1: Schema Updates

- Create proper enum for `returnStatus`
- Make `deliveryServiceName` and `deliveryServiceTrackingId` nullable (filled later)
- Make `billingId` nullable (created on delivery initiation)

### NFR-2: Feature Structure

Create `src/features/returns/` with:

- `db/cache.ts` - Cache tag helpers
- `db/returns.ts` - CRUD operations
- `schemas/returns.ts` - Zod validation (if needed)
- `actions/returns.ts` - Server actions (if needed separately)

### NFR-3: Integration Points

- Integrate with `selectChatOption` action (create return on accept)
- Integrate with `selectAddress` action (update addresses)
- Follow existing caching patterns

---

## Acceptance Criteria

### AC-1: Return Creation

- [ ] When owner clicks "Accept" in chat, a return record is created
- [ ] Return record contains chatSessionId, ownerId, founderId, qrCodeId
- [ ] Return status is set to "pending"
- [ ] Addresses and delivery fields are null initially

### AC-2: Address Updates

- [ ] When founder selects pickup address, return record's `pickupAddressId` is updated
- [ ] When owner selects delivery address, return record's `dropAddressId` is updated
- [ ] After both addresses are set, status updates to "addresses_collected"

### AC-3: Data Integrity

- [ ] Return record has proper foreign key relationships
- [ ] Cache is properly invalidated on updates
- [ ] Error handling follows project patterns

---

## Out of Scope (Parked for Later)

- Returns dashboard page
- Delivery service integration
- Billing creation
- Return cancellation flows
- Notifications

---

## Technical Notes

### Existing Schema Analysis

Current `ReturnsTable` has:

- ✅ All required foreign keys (chatSession, owner, founder, qrCode, addresses, billing)
- ❌ `deliveryServiceName` is NOT NULL (needs to be nullable)
- ❌ `deliveryServiceTrackingId` is NOT NULL (needs to be nullable)
- ❌ `returnStatus` is plain text (needs to be enum)

### Integration Points

1. `selectChatOption` at line ~89 has TODO for return creation
2. `selectAddress` at line ~193 has TODO for address update
3. Need to get `qrCodeId` from token relation
