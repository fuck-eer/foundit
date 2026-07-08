# Shiprocket Hyperlocal API - Dynamic Pickup Address Limitation

**Status**: Critical Issue  
**Date Identified**: February 12, 2026  
**Severity**: High - Blocks core finder-to-owner delivery flow

---

## 1. Problem Statement

The Shiprocket Hyperlocal API **requires pre-registered pickup locations** in the Shiprocket dashboard. It does **not support dynamic pickup coordinates** directly in the Create Order API call.

**Impact on FoundIt**: Our use case requires dynamic pickup addresses (finder's location varies per return request), but Shiprocket only accepts static, pre-registered pickup location identifiers.

---

## 2. Technical Details

### API Constraints

- **Create Order API** only accepts `pickup_location` parameter (string reference to dashboard-registered address)
- `latitude`/`longitude` fields exist **only for DELIVERY address**, not pickup
- No `pickupLatitude`/`pickupLongitude` parameters available in API
- Pickup locations must be added via:
  - Shiprocket Dashboard UI, OR
  - Add Pickup Address API (endpoint: `POST /v1/external/settings/company/addpickup`)

### Our Use Case

```
Finder (dynamic person) → scans QR → creates token → chat with Owner →
provides their address (dynamic location) → system creates delivery order
```

**Key Issue**: Finder's pickup address is different for every return request.

---

## 3. Current Implementation Issue

### Affected File

- **File**: `src/features/delivery/actions/confirmAndCreateOrder.ts`
- **Lines**: ~133-136

### Problematic Code

```typescript
// THIS DOES NOT WORK - API doesn't accept these parameters
pickupLatitude: pickupAddress.latitude,
pickupLongitude: pickupAddress.longitude,
deliveryLatitude: dropAddress.latitude,
deliveryLongitude: dropAddress.longitude,
```

### Actual API Parameters (from docs)

```typescript
{
  pickup_location: "TESTADI",  // Must reference pre-registered location
  latitude: "28.509223937988",  // DELIVERY only
  longitude: "77.067848205566", // DELIVERY only
  // No pickup coordinates accepted
}
```

---

## 4. Potential Solutions (If Staying with Shiprocket)

### Solution A: Dynamic Pickup Registration

**Flow**:

1. When finder selects their address → Call Add Pickup Address API
2. Generate deterministic identifier: `PICKUP-{addressId}` or `PICKUP-{founderId}-{addressId}`
3. Store returned `pickup_code` (or reuse identifier)
4. Use identifier in `pickup_location` when creating order

**Pros**:

- Works with current data model
- No database schema changes needed

**Cons**:

- Extra API call per delivery (latency + potential rate limits)
- Identifier management complexity
- "Already exists" error handling
- Address updates create stale registrations
- Shiprocket may have character limits on `pickup_location` names

**Implementation Complexity**: Medium-High

---

### Solution B: Pre-register on Address Creation

**Flow**:

1. When user adds address to their profile → Call Add Pickup Address API
2. Store `shiprocket_pickup_code` in AddressTable
3. Use stored code when creating orders

**Pros**:

- No latency during order creation
- Cleaner separation of concerns

**Cons**:

- Requires database schema change (new column)
- All addresses get registered even if never used for returns
- Still have address update staleness issue

**Implementation Complexity**: Medium

---

### Solution C: Caching Layer

Store mapping of `addressId → pickup_code` in a separate table or cache.

**Pros**:

- Avoids duplicate registrations
- Fast lookup

**Cons**:

- Additional infrastructure
- Still requires initial registration API call
- Cache invalidation on address updates

**Implementation Complexity**: High

---

## 5. Open Questions

### Registration Timing

- **Q**: When should we call Add Pickup Address API?
  - On address selection in chat?
  - Right before order creation?
  - When address is first saved to profile?

### Identifier Format

- **Q**: What format for pickup_location identifier?
  - `PICKUP-{addressId}` (simpler, unique per address)
  - `PICKUP-{founderId}-{addressId}` (includes user context)
  - `PICKUP-{hash}` (address content hash, handles updates)

### Error Handling

- **Q**: How to handle "pickup location already exists" errors?
  - Silently catch and continue (assume previously registered)?
  - Check for existence first (extra API call)?
  - Implement retry logic?

### Address Updates

- **Q**: What happens when user updates address details?
  - Old pickup_location in Shiprocket has stale data
  - Options:
    1. Generate new identifier with version/timestamp
    2. Update existing (if API supports)
    3. Ignore (minor address changes don't affect delivery)

### API Limits

- **Q**: Shiprocket rate limits and constraints?
  - Character limit on `pickup_location` name?
  - Maximum number of pickup locations per account?
  - Rate limits on Add Pickup Address API?

---

## 6. Recommended Next Steps

### Option 1: Stay with Shiprocket (Higher Effort)

1. Implement Solution A or B above
2. Add comprehensive error handling
3. Test edge cases (duplicate registrations, updates, failures)
4. Monitor API rate limits in production

**Estimated Effort**: 2-3 days development + testing

---

### Option 2: Evaluate Alternative Delivery Partners (Recommended)

Research APIs that support **true dynamic pickup/delivery** without pre-registration:

#### Potential Alternatives

| Provider              | Dynamic Pickup Support | Notes                                 |
| --------------------- | ---------------------- | ------------------------------------- |
| **Dunzo**             | ✓ Appears to support   | Hyperlocal delivery, strong in metros |
| **Shadowfax**         | ? Needs verification   | Last-mile logistics                   |
| **Porter**            | ✓ Likely supports      | On-demand logistics                   |
| **Borzo (ex-WeFast)** | ✓ Confirmed            | API supports dynamic coordinates      |
| **Loadshare**         | ? Needs verification   | Hyperlocal + intercity                |
| **Wefast**            | ✓ Likely supports      | Hyperlocal courier                    |

**Action Items**:

- [ ] Review API documentation for each provider
- [ ] Check pricing models (per delivery, subscription, etc.)
- [ ] Verify coverage areas (match FoundIt target regions)
- [ ] Test API with sample requests
- [ ] Evaluate integration complexity

**Estimated Effort**: 3-5 days research + 2-3 days integration

---

## 7. Decision Criteria

### Stick with Shiprocket If:

- ✓ Acceptable to add extra API call per delivery
- ✓ Can tolerate potential latency/rate limits
- ✓ Limited development time budget
- ✗ Better alternatives don't exist

### Switch Provider If:

- ✓ Another API offers simpler dynamic pickup
- ✓ Better pricing model exists
- ✓ Adding 2-3 days for migration is acceptable
- ✓ Want cleaner long-term architecture

---

## 8. Related Files & References

### Code Files

- `src/services/shiprocket.ts` - Shiprocket API client
- `src/features/delivery/actions/confirmAndCreateOrder.ts` - Order creation logic
- `src/drizzle/schema/Returns.ts` - Return/delivery data model
- `src/drizzle/schema/Addresses.ts` - Address schema

### Documentation

- `.github/knowledge/shiprocket-docs.md` - API documentation
- Shiprocket API Sections:
  - Section 3: Pickup Address (Add Pickup Location API)
  - Section 4: Create Order (Limitations discovered here)

### External Resources

- [Shiprocket Hyperlocal API Docs](https://apiv2.shiprocket.in/v1/external)
- [Shiprocket Dashboard - Pickup Locations](https://app.shiprocket.in/seller/settings)

---

## 9. Implementation Blockers

**Current State**: Implementation is **blocked** until decision is made on:

1. Stick with Shiprocket + implement dynamic registration, OR
2. Migrate to alternative delivery partner with better API

**Priority**: **HIGH** - Core feature cannot function without this resolved

---

## 10. Additional Context

### Why This Wasn't Caught Earlier

- Initial assumption: Hyperlocal APIs support dynamic coordinates (common pattern)
- Documentation review focused on "Create Order" fields
- Connection between `pickup_location` and dashboard registration wasn't immediately obvious

### Lessons Learned

- [ ] Always test critical API flows with actual requests before full implementation
- [ ] Verify assumptions about API capabilities with provider support
- [ ] Consider API limitations during tech stack selection phase

---

**Document Owner**: Development Team  
**Last Updated**: February 12, 2026  
**Next Review**: After delivery partner decision
