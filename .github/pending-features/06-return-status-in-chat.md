# Return Status Population in Chat

**Status**: Pending  
**Priority**: Medium  
**Estimated Effort**: 1-2 days

---

## 1. Overview

Automatically display delivery/return status updates as system messages in the chat interface. When delivery status changes (picked up, in transit, out for delivery, delivered), these updates should appear as timestamped system messages in the chat between owner and finder.

**Current State**: Chat shows user messages and action-based system messages only  
**Target State**: Chat also displays large-scale delivery tracking events as system messages

---

## 2. User Stories

### 2.1 As an Owner

- I want to see when my item has been picked up from the finder
- I want to know when it's out for delivery to my address
- I want confirmation when it's been delivered
- I want all this information in the chat without leaving the page

### 2.2 As a Finder

- I want to see when the delivery partner has picked up the item
- I want confirmation that the item reached the owner
- I want the status history visible in our conversation

---

## 3. Delivery Status Events

### 3.1 Key Events to Display

Based on typical delivery flow:

| Status               | Display in Chat | Message Template                                    |
| -------------------- | --------------- | --------------------------------------------------- |
| **Order Created**    | ✅ Yes          | "Delivery order created. Tracking ID: {trackingId}" |
| **Pickup Scheduled** | ✅ Yes          | "Pickup scheduled for {pickupTime}"                 |
| **Picked Up**        | ✅ Yes          | "Item picked up from finder's location"             |
| **In Transit**       | ✅ Yes          | "Item is in transit to owner's address"             |
| **Out for Delivery** | ✅ Yes          | "Item is out for delivery to owner"                 |
| **Delivered**        | ✅ Yes          | "✓ Item successfully delivered to owner"            |
| **Delivery Failed**  | ✅ Yes          | "⚠️ Delivery attempt failed. Reason: {reason}"      |
| **Cancelled**        | ✅ Yes          | "Delivery cancelled"                                |
| Minor status changes | ❌ No           | (e.g., "at sorting facility", "vehicle changed")    |

**Design Principle**: Only show large-scale events that are meaningful to both parties. Avoid cluttering chat with every minor status change.

---

## 4. Technical Architecture

### 4.1 Data Flow

```
1. Delivery provider webhook triggers
   ↓
2. Webhook handler updates Returns table
   ↓
3. Check if status is "large-scale event"
   ↓
4. If yes: Create system message in Messages table
   ↓
5. Emit real-time event via Socket.io (if implemented)
   ↓
6. Chat UI displays new system message
```

---

### 4.2 Database Schema

#### Current Returns Table

```typescript
// src/drizzle/schema/Returns.ts (existing)

export const ReturnTable = pgTable("returns", {
	id,
	chatSessionId: uuid().references(() => ChatSessionTable.id),
	pickupAddressId: uuid().references(() => AddressTable.id),
	dropAddressId: uuid().references(() => AddressTable.id),

	deliveryOrderId: text(), // Provider's order ID
	deliveryTrackingUrl: text(),
	deliveryProvider: text(),

	status: text(), // Delivery status
	statusUpdatedAt: timestamp({ withTimezone: true }),

	estimatedPickupTime: timestamp({ withTimezone: true }),
	estimatedDeliveryTime: timestamp({ withTimezone: true }),

	actualPickupTime: timestamp({ withTimezone: true }),
	actualDeliveryTime: timestamp({ withTimezone: true }),

	createdAt,
	updatedAt,
});
```

**No schema changes required** - existing status field is sufficient.

---

#### Message Creation for Status Updates

System messages will use existing Messages table:

```typescript
// Example message for status update
{
  chatSessionId: "...",
  senderId: null,                    // System message (no sender)
  messageText: "Item picked up from finder's location",
  messageType: "system",             // System-generated
  actionType: "delivery_status",     // NEW: Identifies as status update
  actionPayload: {                   // NEW: Store status details
    returnId: "...",
    status: "picked_up",
    trackingUrl: "...",
    timestamp: "2026-02-13T10:30:00Z"
  }
}
```

---

### 4.3 Status Update Configuration

#### Define which statuses trigger messages:

```typescript
// src/features/delivery/config/statusMessages.ts

export type DeliveryStatus =
	| "order_created"
	| "pickup_scheduled"
	| "picked_up"
	| "in_transit"
	| "out_for_delivery"
	| "delivered"
	| "delivery_failed"
	| "cancelled";

export interface StatusMessageConfig {
	shouldCreateMessage: boolean;
	messageTemplate: string;
	icon?: string; // Optional emoji/icon
}

export const DELIVERY_STATUS_MESSAGES: Record<
	DeliveryStatus,
	StatusMessageConfig
> = {
	order_created: {
		shouldCreateMessage: true,
		messageTemplate: "Delivery order created. Tracking ID: {{trackingId}}",
		icon: "📦",
	},
	pickup_scheduled: {
		shouldCreateMessage: true,
		messageTemplate: "Pickup scheduled for {{pickupTime}}",
		icon: "📅",
	},
	picked_up: {
		shouldCreateMessage: true,
		messageTemplate: "Item picked up from finder's location",
		icon: "🚚",
	},
	in_transit: {
		shouldCreateMessage: true,
		messageTemplate: "Item is in transit to owner's address",
		icon: "🚚",
	},
	out_for_delivery: {
		shouldCreateMessage: true,
		messageTemplate: "Item is out for delivery to owner",
		icon: "🚚",
	},
	delivered: {
		shouldCreateMessage: true,
		messageTemplate: "✓ Item successfully delivered to owner",
		icon: "✅",
	},
	delivery_failed: {
		shouldCreateMessage: true,
		messageTemplate: "⚠️ Delivery attempt failed. Reason: {{reason}}",
		icon: "⚠️",
	},
	cancelled: {
		shouldCreateMessage: true,
		messageTemplate: "Delivery cancelled",
		icon: "❌",
	},
};

export function getStatusMessage(
	status: DeliveryStatus,
	replacements?: Record<string, string>,
): string {
	const config = DELIVERY_STATUS_MESSAGES[status];
	if (!config) return "";

	let message = config.messageTemplate;

	if (replacements) {
		Object.entries(replacements).forEach(([key, value]) => {
			message = message.replace(new RegExp(`{{${key}}}`, "g"), value);
		});
	}

	// Prepend icon if available
	if (config.icon) {
		message = `${config.icon} ${message}`;
	}

	return message;
}
```

---

### 4.4 Delivery Status Update Handler

#### Update webhook handler to create system messages:

```typescript
// src/app/api/webhooks/{provider}/route.ts

import { updateDeliveryStatus } from "@/features/delivery/db/delivery";
import { insertMessage } from "@/features/messages/db/messages";
import {
	DELIVERY_STATUS_MESSAGES,
	getStatusMessage,
} from "@/features/delivery/config/statusMessages";
import { emitToChat } from "@/lib/socket/server"; // If websockets implemented
import dayjs from "dayjs";

export async function POST(req: Request) {
	// ... webhook verification ...

	const { orderId, status, timestamp, reason } = await req.json();

	// 1. Update Returns table
	const returnRecord = await updateDeliveryStatus(orderId, {
		status,
		statusUpdatedAt: new Date(timestamp),
	});

	if (!returnRecord) {
		return new Response("Return record not found", { status: 404 });
	}

	// 2. Check if this status should create a chat message
	const statusConfig = DELIVERY_STATUS_MESSAGES[status as DeliveryStatus];

	if (statusConfig?.shouldCreateMessage) {
		// 3. Generate message text
		const messageText = getStatusMessage(status as DeliveryStatus, {
			trackingId: returnRecord.deliveryOrderId || "N/A",
			pickupTime: returnRecord.estimatedPickupTime
				? dayjs(returnRecord.estimatedPickupTime).format("MMM D, h:mm A")
				: "TBD",
			reason: reason || "Unknown",
		});

		// 4. Create system message
		const message = await insertMessage({
			chatSessionId: returnRecord.chatSessionId!,
			senderId: null, // System message
			messageText,
			messageType: "system",
			actionType: "delivery_status",
			actionPayload: {
				returnId: returnRecord.id,
				status,
				trackingUrl: returnRecord.deliveryTrackingUrl,
				timestamp,
			},
		});

		// 5. Emit real-time update (if websockets implemented)
		if (typeof emitToChat === "function") {
			emitToChat(returnRecord.chatSessionId!, "message:new", message);

			emitToChat(returnRecord.chatSessionId!, "delivery:status", {
				orderId,
				status,
				timestamp,
			});
		}
	}

	return new Response("OK", { status: 200 });
}
```

---

### 4.5 Database Operations

```typescript
// src/features/delivery/db/delivery.ts

import { db } from "@/drizzle/db";
import { ReturnTable } from "@/drizzle/schema";
import { eq } from "drizzle-orm";

export const updateDeliveryStatus = async (
	deliveryOrderId: string,
	updates: {
		status: string;
		statusUpdatedAt: Date;
		actualPickupTime?: Date;
		actualDeliveryTime?: Date;
	},
) => {
	const [returnRecord] = await db
		.update(ReturnTable)
		.set(updates)
		.where(eq(ReturnTable.deliveryOrderId, deliveryOrderId))
		.returning();

	if (!returnRecord) throw new Error("Return record not found");

	// Revalidate cache if needed
	// revalidateReturnCache(returnRecord.id);

	return returnRecord;
};
```

---

## 5. UI Components

### 5.1 Delivery Status Message Component

```tsx
// src/features/delivery/components/DeliveryStatusMessage.tsx

import { MessageTable } from "@/drizzle/schema";
import dayjs from "dayjs";

interface DeliveryStatusMessageProps {
	message: typeof MessageTable.$inferSelect;
}

export function DeliveryStatusMessage({ message }: DeliveryStatusMessageProps) {
	const payload = message.actionPayload as {
		returnId: string;
		status: string;
		trackingUrl?: string;
		timestamp: string;
	};

	return (
		<div className='flex justify-center my-4'>
			<div className='bg-muted/50 rounded-lg px-4 py-2 max-w-md text-center'>
				<p className='text-sm text-muted-foreground mb-1'>
					{dayjs(message.createdAt).format("MMM D, h:mm A")}
				</p>
				<p className='text-sm font-medium'>{message.messageText}</p>
				{payload.trackingUrl && (
					<a
						href={payload.trackingUrl}
						target='_blank'
						rel='noopener noreferrer'
						className='text-xs text-primary hover:underline mt-2 inline-block'
					>
						Track Delivery →
					</a>
				)}
			</div>
		</div>
	);
}
```

---

### 5.2 Integration in Chat

```tsx
// src/features/chatSessions/components/ChatMessages.tsx

import { DeliveryStatusMessage } from "@/features/delivery/components/DeliveryStatusMessage";

export function ChatMessages({ messages }: { messages: Message[] }) {
	return (
		<div className='space-y-4'>
			{messages.map((message) => {
				// Render delivery status messages differently
				if (message.actionType === "delivery_status") {
					return <DeliveryStatusMessage key={message.id} message={message} />;
				}

				// Render other system messages
				if (message.messageType === "system") {
					return <SystemMessage key={message.id} message={message} />;
				}

				// Render user messages
				return <UserMessage key={message.id} message={message} />;
			})}
		</div>
	);
}
```

---

## 6. Testing Scenarios

### 6.1 Webhook Testing

1. **Mock Webhook Requests**:

```typescript
// Test webhook with different statuses
const testStatuses = ["order_created", "picked_up", "in_transit", "delivered"];

for (const status of testStatuses) {
	const response = await fetch("/api/webhooks/delivery", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({
			orderId: "TEST_ORDER_123",
			status,
			timestamp: new Date().toISOString(),
		}),
	});

	// Verify message was created
	const messages = await getMessagesByChatId(chatId);
	expect(messages).toContainStatusMessage(status);
}
```

2. **Verify Message Creation**:
   - [ ] System message created for large-scale events
   - [ ] No message for minor status changes
   - [ ] Message text uses correct template
   - [ ] Payload contains all necessary data

---

### 6.2 UI Testing

- [ ] Status messages display correctly in chat
- [ ] Messages are centered and styled distinctly
- [ ] Timestamp shows correctly
- [ ] Tracking link works (if present)
- [ ] Messages appear in chronological order
- [ ] Real-time updates work (if websockets implemented)

---

### 6.3 Edge Cases

- [ ] Multiple rapid status updates
- [ ] Status update for closed chat session
- [ ] Invalid status value handling
- [ ] Missing tracking URL handling
- [ ] Webhook failure/retry scenarios

---

## 7. Implementation Plan

### Phase 1: Configuration (2 hours)

1. [ ] Create status messages config file
2. [ ] Define message templates
3. [ ] Add message generation function

### Phase 2: Webhook Integration (2 hours)

1. [ ] Update webhook handler
2. [ ] Add status to message creation logic
3. [ ] Test with mock webhooks

### Phase 3: UI Components (2 hours)

1. [ ] Create DeliveryStatusMessage component
2. [ ] Update ChatMessages to render status messages
3. [ ] Style status messages distinctly

### Phase 4: Testing (2 hours)

1. [ ] Unit tests for status message generation
2. [ ] Integration tests for webhook flow
3. [ ] Manual UI testing
4. [ ] Edge case testing

---

## 8. Future Enhancements

### 8.1 Rich Status Display

Add more visual elements:

```tsx
<DeliveryStatusTimeline>
	<TimelineItem completed icon='✓'>
		Order Created
	</TimelineItem>
	<TimelineItem completed icon='🚚'>
		Picked Up
	</TimelineItem>
	<TimelineItem current icon='🚚'>
		In Transit
	</TimelineItem>
	<TimelineItem icon='📍'>Out for Delivery</TimelineItem>
	<TimelineItem icon='✅'>Delivered</TimelineItem>
</DeliveryStatusTimeline>
```

### 8.2 Map Integration

Show real-time location on map (if provider supports):

```tsx
<DeliveryMap orderId={orderId} trackingUrl={trackingUrl} />
```

### 8.3 Estimated Time Display

```tsx
<StatusMessage>
	Item is in transit
	<EstimatedArrival>Expected: Today, 3:00 PM</EstimatedArrival>
</StatusMessage>
```

---

## 9. Files to Create/Modify

### New Files

- [ ] `src/features/delivery/config/statusMessages.ts`
- [ ] `src/features/delivery/components/DeliveryStatusMessage.tsx`
- [ ] `src/features/delivery/db/delivery.ts` (if doesn't exist)

### Modified Files

- [ ] `src/app/api/webhooks/{provider}/route.ts` - Add message creation
- [ ] `src/features/chatSessions/components/ChatMessages.tsx` - Render status messages
- [ ] `src/features/messages/db/messages.ts` - Support null senderId for system messages

---

## 10. Success Criteria

- ✅ Delivery status updates appear as system messages in chat
- ✅ Only large-scale events create messages (not every minor update)
- ✅ Status messages are visually distinct from user messages
- ✅ Messages include timestamp and relevant details
- ✅ Tracking links work correctly
- ✅ Real-time updates work (if websockets implemented)
- ✅ No duplicate messages for same status update
- ✅ Error handling gracefully handles webhook failures

---

**Document Owner**: Development Team  
**Created**: February 13, 2026  
**Status**: Ready for Implementation  
**Dependencies**:

- 05-websockets-realtime.md (optional, for real-time updates)
- Delivery partner integration (webhook support)
