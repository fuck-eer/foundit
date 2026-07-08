# Change Delivery Partner Migration

**Status**: Pending  
**Priority**: HIGH - Blocking Feature  
**Estimated Effort**: 3-5 days (research + integration)  
**Related**: `.github/mustChange/shiprocket-dynamic-pickup-limitation.md`

---

## 1. Problem Statement

Current delivery partner (Shiprocket Hyperlocal API) **does not support dynamic pickup addresses** for customer-to-customer (C2C) delivery, which is a core requirement for FoundIt's finder-to-owner flow.

**Critical Issue**: Shiprocket requires pre-registered pickup locations in their dashboard. Our use case requires dynamic pickup addresses (finder's location varies per return request).

**Reference**: See [shiprocket-dynamic-pickup-limitation.md](../mustChange/shiprocket-dynamic-pickup-limitation.md) for full technical details.

---

## 2. Requirements for New Delivery Partner

### 2.1 Must-Have Features

- ✅ **Dynamic Pickup Coordinates**: Accept latitude/longitude for pickup without pre-registration
- ✅ **Dynamic Delivery Coordinates**: Accept latitude/longitude for delivery address
- ✅ **C2C Delivery Support**: Customer-to-customer delivery (not just business-to-customer)
- ✅ **Hyperlocal Coverage**: Same-city, same-day delivery capabilities
- ✅ **Real-time Tracking**: API for tracking delivery status updates
- ✅ **Reasonable Pricing**: Per-delivery pricing model that fits our use case

### 2.2 Nice-to-Have Features

- 🔹 Delivery time estimates
- 🔹 Multiple delivery speed options (express, standard)
- 🔹 Proof of delivery (signature, photo)
- 🔹 Insurance options
- 🔹 Package size/weight flexibility
- 🔹 COD support (future billing integration)
- 🔹 Webhook support for status updates
- 🔹 Sandbox/test environment

---

## 3. Candidate Delivery Partners

Based on research from the limitation document, the following providers should be evaluated:

### 3.1 Dunzo

**Website**: https://www.dunzo.com  
**API Docs**: https://developers.dunzo.com

**Pros**:

- ✓ Strong presence in metros (Bangalore, Mumbai, Delhi, Pune, etc.)
- ✓ Hyperlocal delivery focus
- ✓ Likely supports dynamic coordinates
- ✓ Good brand recognition

**Cons**:

- ? API availability (need to verify if public API exists)
- ? Pricing structure
- ? Coverage areas (mostly tier-1 cities)

**Status**: ⚠️ Needs API verification

---

### 3.2 Porter (Porter.in)

**Website**: https://porter.in  
**API Docs**: https://porter.in/partners

**Pros**:

- ✓ On-demand logistics platform
- ✓ Multiple vehicle options (bike, mini-truck, etc.)
- ✓ City-wide coverage
- ✓ Likely supports dynamic pickup/delivery

**Cons**:

- ? API documentation accessibility
- ? Pricing per delivery
- ? Focus on larger deliveries (might be overkill for small items)

**Status**: ⚠️ Needs API documentation review

---

### 3.3 Borzo (formerly WeFast)

**Website**: https://borzodelivery.com  
**API Docs**: https://borzodelivery.com/en/api

**Pros**:

- ✅ Confirmed support for dynamic coordinates
- ✓ Hyperlocal courier service
- ✓ International presence (reliability indicator)
- ✓ Clear API documentation available
- ✓ Per-delivery pricing

**Cons**:

- ? Coverage in India (need to verify city availability)
- ? Pricing competitiveness
- ? Integration complexity

**Status**: ✅ High potential - API confirmed to support dynamic addresses

---

### 3.4 Shadowfax

**Website**: https://www.shadowfax.in  
**API Docs**: https://shadowfax.in/api (needs verification)

**Pros**:

- ✓ Last-mile logistics focus
- ✓ Large operational scale
- ✓ Multiple city coverage

**Cons**:

- ? B2B focus (might not support C2C)
- ? API availability for small-scale integrations
- ? Minimum order requirements

**Status**: ⚠️ Needs verification if C2C is supported

---

### 3.5 Wefast

**Website**: https://www.wefast.in  
**API Docs**: (needs research)

**Pros**:

- ✓ Hyperlocal courier service
- ✓ Likely supports dynamic addresses

**Cons**:

- ? Limited information available
- ? API documentation
- ? Coverage areas

**Status**: ⚠️ Needs further research

---

### 3.6 Loadshare

**Website**: https://www.loadshare.net  
**API Docs**: (needs research)

**Pros**:

- ✓ Hyperlocal + intercity capabilities
- ✓ Tech-focused logistics company

**Cons**:

- ? Dynamic address support
- ? B2B vs B2C/C2C support
- ? API accessibility

**Status**: ⚠️ Needs verification

---

## 4. Evaluation Criteria

### 4.1 Technical Evaluation Checklist

For each candidate provider, verify:

- [ ] API supports dynamic pickup latitude/longitude
- [ ] API supports dynamic delivery latitude/longitude
- [ ] No pre-registration of addresses required
- [ ] Order creation endpoint documented
- [ ] Status tracking endpoint available
- [ ] Authentication method (API key, OAuth, etc.)
- [ ] Rate limits acceptable for our use case
- [ ] Test/sandbox environment available

### 4.2 Business Evaluation Checklist

- [ ] Coverage includes our target cities
- [ ] Pricing model fits our economics
- [ ] C2C delivery explicitly supported (or not prohibited)
- [ ] Company stability (funding, track record)
- [ ] Support/documentation quality
- [ ] Onboarding process complexity
- [ ] Contract requirements (minimum volume, etc.)

### 4.3 Integration Complexity

- [ ] API complexity level (simple REST vs complex)
- [ ] Authentication flow complexity
- [ ] Webhook support (or polling required)
- [ ] Error handling clarity
- [ ] SDK availability (Node.js/TypeScript)

---

## 5. Testing Protocol

### 5.1 API Testing Checklist

For shortlisted providers:

1. **Registration**
   - [ ] Sign up for API access
   - [ ] Receive credentials
   - [ ] Access test environment
2. **Create Order Test**

   ```typescript
   // Test with dynamic coordinates
   const testOrder = {
   	pickupLatitude: "28.7041",
   	pickupLongitude: "77.1025",
   	pickupAddress: "Test Pickup Location, Delhi",
   	deliveryLatitude: "28.5355",
   	deliveryLongitude: "77.3910",
   	deliveryAddress: "Test Delivery Location, Noida",
   	itemDescription: "Test Item",
   	// ... other fields
   };
   ```

   - [ ] Successfully creates order
   - [ ] Returns tracking ID
   - [ ] No pre-registration errors

3. **Status Tracking Test**
   - [ ] Can retrieve order status
   - [ ] Status updates are timely
   - [ ] Webhook/callback works (if supported)
4. **Error Handling Test**
   - [ ] Invalid coordinates handled gracefully
   - [ ] Service unavailability response
   - [ ] Rate limit behavior

### 5.2 Sample Integration Code

Create test integration file:

```typescript
// src/tests/delivery-providers/{provider}.test.ts

import { createOrder, trackOrder } from "@/services/{provider}";

describe("{Provider} Integration", () => {
	it("should create order with dynamic pickup", async () => {
		const order = await createOrder({
			pickupLatitude: "28.7041",
			pickupLongitude: "77.1025",
			// ...
		});

		expect(order.id).toBeDefined();
		expect(order.status).toBe("created");
	});

	it("should track order status", async () => {
		const status = await trackOrder("TEST_ORDER_ID");
		expect(status).toBeDefined();
	});
});
```

---

## 6. Migration Implementation Plan

### Phase 1: Research & Selection (Day 1-2)

1. **Day 1 Morning**: API documentation review
   - [ ] Dunzo API docs
   - [ ] Porter API docs
   - [ ] Borzo API docs
   - [ ] Shadowfax verification
2. **Day 1 Afternoon**: Create comparison matrix
   - [ ] Technical capabilities comparison
   - [ ] Pricing comparison
   - [ ] Coverage comparison
3. **Day 2**: Testing shortlisted providers
   - [ ] Sign up for test accounts
   - [ ] Run sample API requests
   - [ ] Verify dynamic address support

**Deliverable**: Provider selection decision with justification

---

### Phase 2: Service Layer Refactoring (Day 3)

1. Create provider-agnostic interface:

```typescript
// src/services/delivery/types.ts

export interface DeliveryProvider {
	createOrder(params: CreateOrderParams): Promise<OrderResponse>;
	trackOrder(orderId: string): Promise<TrackingStatus>;
	cancelOrder(orderId: string): Promise<CancelResponse>;
	estimatePrice(params: EstimateParams): Promise<PriceEstimate>;
}

export interface CreateOrderParams {
	pickupLatitude: string;
	pickupLongitude: string;
	pickupAddress: string;
	pickupContactName: string;
	pickupContactPhone: string;

	deliveryLatitude: string;
	deliveryLongitude: string;
	deliveryAddress: string;
	deliveryContactName: string;
	deliveryContactPhone: string;

	itemDescription: string;
	itemValue?: number;
}
```

2. Refactor existing service:

```typescript
// src/services/delivery/shiprocket.ts (keep for reference)
// src/services/delivery/{newProvider}.ts (new implementation)
// src/services/delivery/index.ts (provider factory)

import { env } from "@/data/env/server";

export function getDeliveryProvider(): DeliveryProvider {
	const provider = env.DELIVERY_PROVIDER; // "shiprocket" | "dunzo" | "borzo", etc.

	switch (provider) {
		case "borzo":
			return new BorzoProvider();
		// case "shiprocket":
		//   return new ShiprocketProvider(); (legacy, keep commented)
		default:
			throw new Error(`Unknown delivery provider: ${provider}`);
	}
}
```

**Files to modify**:

- [ ] `src/services/delivery/types.ts` (create)
- [ ] `src/services/delivery/{provider}.ts` (create)
- [ ] `src/services/delivery/index.ts` (create factory)
- [ ] `src/features/delivery/actions/confirmAndCreateOrder.ts` (update imports)

---

### Phase 3: Provider Implementation (Day 4)

1. Implement new provider service:

```typescript
// src/services/delivery/borzo.ts (example)

import { env } from "@/data/env/server";
import type {
	DeliveryProvider,
	CreateOrderParams,
	OrderResponse,
} from "./types";

export class BorzoProvider implements DeliveryProvider {
	private apiKey: string;
	private baseUrl: string;

	constructor() {
		this.apiKey = env.BORZO_API_KEY;
		this.baseUrl = env.BORZO_API_URL;
	}

	async createOrder(params: CreateOrderParams): Promise<OrderResponse> {
		const response = await fetch(`${this.baseUrl}/orders`, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Authorization: `Bearer ${this.apiKey}`,
			},
			body: JSON.stringify({
				// Map our params to provider's format
				pickup: {
					latitude: params.pickupLatitude,
					longitude: params.pickupLongitude,
					address: params.pickupAddress,
					contact_name: params.pickupContactName,
					contact_phone: params.pickupContactPhone,
				},
				delivery: {
					latitude: params.deliveryLatitude,
					longitude: params.deliveryLongitude,
					address: params.deliveryAddress,
					contact_name: params.deliveryContactName,
					contact_phone: params.deliveryContactPhone,
				},
				// ... other fields
			}),
		});

		if (!response.ok) {
			throw new Error(`Borzo API error: ${response.statusText}`);
		}

		const data = await response.json();
		return {
			orderId: data.order_id,
			trackingUrl: data.tracking_url,
			status: data.status,
		};
	}

	// Implement other interface methods...
}
```

2. Update action files:

```typescript
// src/features/delivery/actions/confirmAndCreateOrder.ts

import { getDeliveryProvider } from "@/services/delivery";

export const confirmAndCreateOrder = async (chatSessionId: string) => {
	// ... validation logic ...

	const deliveryProvider = getDeliveryProvider();

	try {
		const order = await deliveryProvider.createOrder({
			pickupLatitude: pickupAddress.latitude!,
			pickupLongitude: pickupAddress.longitude!,
			pickupAddress: formatAddress(pickupAddress),
			pickupContactName: founder.username,
			pickupContactPhone: founder.phoneNo!,

			deliveryLatitude: dropAddress.latitude!,
			deliveryLongitude: dropAddress.longitude!,
			deliveryAddress: formatAddress(dropAddress),
			deliveryContactName: owner.username,
			deliveryContactPhone: owner.phoneNo!,

			itemDescription: "Lost & Found Item Return",
		});

		// ... save to database ...
	} catch (error) {
		// ... error handling ...
	}
};
```

**Files to modify**:

- [ ] `src/features/delivery/actions/confirmAndCreateOrder.ts`
- [ ] `src/features/delivery/actions/trackDelivery.ts` (if exists)
- [ ] Any other files importing from `services/shiprocket.ts`

---

### Phase 4: Database Updates (Day 4)

If provider-specific fields change:

1. Update Returns schema if needed:

```typescript
// src/drizzle/schema/Returns.ts

export const ReturnTable = pgTable("returns", {
	// ... existing fields ...

	// Provider-agnostic fields
	deliveryOrderId: text(), // Provider's order ID
	deliveryTrackingUrl: text(),
	deliveryProvider: text().default("borzo"), // Track which provider

	// Remove Shiprocket-specific fields if any
	// shiprocketOrderId: text(), // REMOVE or keep as nullable
});
```

2. Generate and run migration:

```bash
npm run db:generate
npm run db:migrate
```

**Files to modify**:

- [ ] `src/drizzle/schema/Returns.ts`
- [ ] Run migrations

---

### Phase 5: Environment Variables (Day 5)

1. Update server env schema:

```typescript
// src/data/env/server.ts

export const env = createEnv({
	server: {
		// ... existing vars ...

		// Delivery provider config
		DELIVERY_PROVIDER: z.enum(["borzo", "dunzo", "porter"]).default("borzo"),

		// Provider-specific credentials
		BORZO_API_KEY: z.string().min(1),
		BORZO_API_URL: z.string().url(),

		// Keep Shiprocket as optional (legacy)
		// SHIPROCKET_API_KEY: z.string().optional(),
		// SHIPROCKET_API_URL: z.string().optional(),
	},
	experimental__runtimeEnv: process.env,
});
```

2. Update `.env.local`:

```env
DELIVERY_PROVIDER=borzo
BORZO_API_KEY=your_borzo_api_key
BORZO_API_URL=https://api.borzodelivery.com/v1

# Remove or comment out Shiprocket vars
# SHIPROCKET_API_KEY=...
```

**Files to modify**:

- [ ] `src/data/env/server.ts`
- [ ] `.env.local`
- [ ] `.env.example` (if exists)

---

### Phase 6: Testing (Day 5)

1. **Unit Tests**
   - [ ] Provider service methods
   - [ ] Error handling
   - [ ] Response parsing
2. **Integration Tests**
   - [ ] Full order creation flow
   - [ ] Status tracking
   - [ ] Error scenarios
3. **Manual Testing**
   - [ ] Create real test order
   - [ ] Verify tracking works
   - [ ] Test edge cases

---

## 7. Rollback Plan

### If Migration Fails

1. Keep Shiprocket code commented (don't delete)
2. Environment variable switch: `DELIVERY_PROVIDER=shiprocket`
3. Database fields remain compatible
4. Can revert in < 1 hour if critical issues found

### Gradual Migration Strategy (Optional)

- Run both providers in parallel initially
- Use feature flag to control which provider is used
- Monitor success rates before full cutover

---

## 8. Documentation Updates

After migration:

- [ ] Update `.github/knowledge/` with new provider docs
- [ ] Update README.md with new env vars
- [ ] Archive Shiprocket documentation
- [ ] Document migration decision and reasoning
- [ ] Update API integration guides

---

## 9. Monitoring & Alerts

Post-migration monitoring:

- [ ] Track delivery creation success rate
- [ ] Monitor API response times
- [ ] Set up alerts for API errors
- [ ] Log all delivery operations
- [ ] Track cost per delivery

---

## 10. Success Criteria

- ✅ Orders created with dynamic pickup addresses without pre-registration
- ✅ Delivery tracking works correctly
- ✅ No data loss during migration
- ✅ Cost per delivery within acceptable range
- ✅ API response times < 2 seconds
- ✅ Zero critical bugs in production for 1 week

---

## 11. Decision Matrix

| Provider   | Dynamic Pickup | API Quality | Coverage | Pricing | Total Score |
| ---------- | -------------- | ----------- | -------- | ------- | ----------- |
| Borzo      | ✅ Confirmed   | ⭐⭐⭐⭐    | ⭐⭐⭐   | ⭐⭐⭐  | 13/15       |
| Dunzo      | ⚠️ Likely      | ⭐⭐⭐      | ⭐⭐⭐⭐ | ⭐⭐    | 11/15       |
| Porter     | ⚠️ Likely      | ⭐⭐        | ⭐⭐⭐   | ⭐⭐    | 9/15        |
| Shadowfax  | ❓ Unknown     | ⭐⭐        | ⭐⭐⭐   | ⭐⭐    | TBD         |
| Shiprocket | ❌ No          | ⭐⭐⭐      | ⭐⭐⭐⭐ | ⭐⭐⭐  | N/A (block) |

_Scores to be updated after API testing_

---

**Document Owner**: Development Team  
**Created**: February 13, 2026  
**Status**: Ready for Research Phase  
**Priority**: HIGH - Blocking core functionality
