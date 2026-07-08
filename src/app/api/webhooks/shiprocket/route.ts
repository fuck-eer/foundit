/**
 * Shiprocket Webhook Handler
 *
 * This endpoint receives tracking updates from Shiprocket for hyperlocal
 * deliveries. It updates the Returns table with the latest status and
 * inserts system messages into the chat to keep users informed.
 *
 * @module api/webhooks/shiprocket
 *
 * ## Webhook Configuration
 *
 * Configure in Shiprocket dashboard:
 * 1. Go to Settings → Webhooks
 * 2. Add webhook URL: `https://your-domain.com/api/webhooks/shiprocket`
 * 3. Select events: All tracking events
 *
 * ## Status Flow
 *
 * ```
 * pickup_pending → pickup_scheduled → out_for_pickup → pickup_complete
 *                                                           ↓
 *                                            in_transit → out_for_delivery → delivered
 *                                                           ↓
 *                                                    (or) rto/cancelled/lost
 * ```
 *
 * ## Idempotency
 *
 * The handler is idempotent - if the same status update is received twice,
 * the second request will return "Already processed" without making changes.
 */

import { headers } from "next/headers";
import { db } from "@/drizzle/db";
import { ReturnsTable, MessageTable, ChatSessionTable } from "@/drizzle/schema";
import { eq } from "drizzle-orm";
import { revalidateTag } from "next/cache";
import { getIdTag } from "@/lib/dataCache";
import { env } from "@/data/env/server";

/**
 * Maps Shiprocket status strings to our internal return status enum.
 * Used to normalize status updates across different courier partners.
 */
const STATUS_MAP: Record<string, typeof ReturnsTable.$inferSelect.returnStatus> = {
	pickup_pending: "delivery_initiated",
	pickup_scheduled: "delivery_initiated",
	out_for_pickup: "delivery_initiated",
	pickup_complete: "in_transit",
	in_transit: "in_transit",
	out_for_delivery: "in_transit",
	delivered: "delivered",
	rto: "cancelled",
	cancelled: "cancelled",
	lost: "cancelled",
};

/**
 * Human-readable status messages displayed in the chat interface.
 * Each status has an emoji and descriptive message for the user.
 */
const STATUS_MESSAGES: Record<string, string> = {
	pickup_pending: "📦 Pickup is pending. Waiting for rider assignment.",
	pickup_scheduled: "🚚 Pickup has been scheduled. A rider will arrive soon.",
	out_for_pickup: "🏃 Rider is on the way to pick up your item!",
	pickup_complete: "✅ Item has been picked up and is on its way!",
	in_transit: "🚛 Your item is in transit.",
	out_for_delivery: "🏃 Rider is out for delivery. Your item will arrive soon!",
	delivered: "🎉 Your item has been delivered successfully!",
	rto: "↩️ Return to origin initiated. The delivery could not be completed.",
	cancelled: "❌ Delivery has been cancelled.",
	lost: "⚠️ Unfortunately, the shipment has been reported as lost.",
};

/**
 * Payload structure received from Shiprocket webhook.
 * Only required fields are strictly typed; others are optional.
 */
interface ShiprocketWebhookPayload {
	/** Shiprocket shipment ID (primary identifier) */
	shipment_id: string;
	/** Shiprocket order ID */
	order_id?: string;
	/** Airway Bill / tracking number */
	awb?: string;
	/** Current status string (e.g., "delivered", "in_transit") */
	current_status?: string;
	/** Numeric status code */
	current_status_id?: number;
	/** Array of tracking events/scans */
	scans?: Array<{
		location: string;
		date: string;
		activity: string;
		status: string;
	}>;
	/** Estimated time of delivery */
	etd?: string;
	/** Name of the courier service */
	courier_name?: string;
}

/**
 * Handle incoming webhook POST requests from Shiprocket.
 *
 * @param req - Incoming request with webhook payload
 * @returns JSON response with processing status
 */
export async function POST(req: Request) {
	try {
		const headerPayload = await headers();

		// Optional: Verify webhook signature if secret is configured
		if (env.SHIPROCKET_WEBHOOK_SECRET) {
			const signature = headerPayload.get("x-shiprocket-signature");
			// TODO: Implement signature verification when Shiprocket provides the mechanism
			// For now, we'll log if signature is missing but continue processing
			if (!signature) {
				console.warn("Shiprocket webhook: No signature header present");
			}
		}

		const body = (await req.json()) as ShiprocketWebhookPayload;

		const { shipment_id, current_status, awb } = body;

		if (!shipment_id) {
			return new Response("Missing shipment_id", { status: 400 });
		}

		// Find the return record by Shiprocket shipment ID
		const returnRecord = await db.query.ReturnsTable.findFirst({
			where: eq(ReturnsTable.shiprocketShipmentId, shipment_id),
		});

		if (!returnRecord) {
			console.warn(`No return found for shipment_id: ${shipment_id}`);
			return new Response("Return not found", { status: 404 });
		}

		// Get mapped status
		const mappedStatus = current_status
			? STATUS_MAP[current_status.toLowerCase()]
			: undefined;

		// Idempotency check - skip if status hasn't changed
		if (mappedStatus && returnRecord.returnStatus === mappedStatus) {
			return new Response("Already processed", { status: 200 });
		}

		// Update return record
		const updateData: Partial<typeof ReturnsTable.$inferInsert> = {};

		if (mappedStatus) {
			updateData.returnStatus = mappedStatus;
		}

		if (awb && !returnRecord.awbNumber) {
			updateData.awbNumber = awb;
		}

		if (Object.keys(updateData).length > 0) {
			await db
				.update(ReturnsTable)
				.set(updateData)
				.where(eq(ReturnsTable.id, returnRecord.id));
		}

		// Update chat session step if delivered or cancelled
		if (mappedStatus === "delivered" && returnRecord.chatSessionId) {
			await db
				.update(ChatSessionTable)
				.set({ currentStep: "return_completed", completedAt: new Date() })
				.where(eq(ChatSessionTable.id, returnRecord.chatSessionId));
		} else if (mappedStatus === "cancelled" && returnRecord.chatSessionId) {
			await db
				.update(ChatSessionTable)
				.set({ currentStep: "return_cancelled" })
				.where(eq(ChatSessionTable.id, returnRecord.chatSessionId));
		}

		// Insert system message in chat
		if (current_status && returnRecord.chatSessionId) {
			const statusMessage =
				STATUS_MESSAGES[current_status.toLowerCase()] ||
				`📦 Delivery status updated: ${current_status}`;

			await db.insert(MessageTable).values({
				chatSessionId: returnRecord.chatSessionId,
				senderId: returnRecord.ownerId, // System message attributed to owner
				messageText: statusMessage,
				messageType: "system",
				actionType: "delivery_update",
				actionPayload: {
					status: current_status,
					shipmentId: shipment_id,
					awb: awb || returnRecord.awbNumber,
					timestamp: new Date().toISOString(),
				},
			});

			// Revalidate cache
			revalidateTag(getIdTag("chatSessions", returnRecord.chatSessionId));
			revalidateTag(getIdTag("messages", returnRecord.chatSessionId));
		}

		if (returnRecord.ownerId) {
			revalidateTag(getIdTag("returns", returnRecord.id));
		}

		return new Response("OK", { status: 200 });
	} catch (error) {
		console.error("Shiprocket webhook error:", error);
		return new Response("Internal server error", { status: 500 });
	}
}

// Handle GET for webhook verification (if Shiprocket uses it)
export async function GET() {
	return new Response("Shiprocket webhook endpoint is active", { status: 200 });
}
