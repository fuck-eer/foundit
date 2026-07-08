import { db } from "@/drizzle/db";
import { ReturnsTable } from "@/drizzle/schema";
import { eq } from "drizzle-orm";
import { revalidateDeliveryCache } from "./cache";

/**
 * Update return record with Shiprocket order details
 */
export const updateReturnWithShiprocketOrder = async ({
	returnId,
	shiprocketOrderId,
	shiprocketShipmentId,
	deliveryServiceName = "Shiprocket",
}: {
	returnId: string;
	shiprocketOrderId: string;
	shiprocketShipmentId: string;
	deliveryServiceName?: string;
}) => {
	const [updatedReturn] = await db
		.update(ReturnsTable)
		.set({
			shiprocketOrderId,
			shiprocketShipmentId,
			deliveryServiceName,
			deliveryServiceTrackingId: shiprocketShipmentId,
			returnStatus: "delivery_initiated",
		})
		.where(eq(ReturnsTable.id, returnId))
		.returning();

	if (updatedReturn == null) {
		throw new Error("Failed to update return with Shiprocket order details");
	}

	if (updatedReturn.ownerId) {
		revalidateDeliveryCache(updatedReturn.id, updatedReturn.ownerId);
	}

	return updatedReturn;
};

/**
 * Update return record with AWB number
 */
export const updateReturnWithAWB = async ({
	returnId,
	awbNumber,
}: {
	returnId: string;
	awbNumber: string;
}) => {
	const [updatedReturn] = await db
		.update(ReturnsTable)
		.set({
			awbNumber,
			returnStatus: "in_transit",
		})
		.where(eq(ReturnsTable.id, returnId))
		.returning();

	if (updatedReturn == null) {
		throw new Error("Failed to update return with AWB number");
	}

	if (updatedReturn.ownerId) {
		revalidateDeliveryCache(updatedReturn.id, updatedReturn.ownerId);
	}

	return updatedReturn;
};

/**
 * Update return status based on webhook event
 */
export const updateReturnStatus = async ({
	shiprocketShipmentId,
	status,
}: {
	shiprocketShipmentId: string;
	status: "pending" | "addresses_collected" | "delivery_initiated" | "in_transit" | "delivered" | "completed" | "cancelled";
}) => {
	const [updatedReturn] = await db
		.update(ReturnsTable)
		.set({
			returnStatus: status,
		})
		.where(eq(ReturnsTable.shiprocketShipmentId, shiprocketShipmentId))
		.returning();

	if (updatedReturn == null) {
		throw new Error("Failed to update return status");
	}

	if (updatedReturn.ownerId) {
		revalidateDeliveryCache(updatedReturn.id, updatedReturn.ownerId);
	}

	return updatedReturn;
};

/**
 * Get return by chat session ID with addresses
 */
export const getReturnByChatSessionId = async (chatSessionId: string) => {
	return db.query.ReturnsTable.findFirst({
		where: eq(ReturnsTable.chatSessionId, chatSessionId),
		with: {
			pickupAddress: true,
			dropAddress: true,
			owner: true,
			founder: true,
		},
	});
};

/**
 * Get return by Shiprocket shipment ID
 */
export const getReturnByShiprocketShipmentId = async (
	shiprocketShipmentId: string
) => {
	return db.query.ReturnsTable.findFirst({
		where: eq(ReturnsTable.shiprocketShipmentId, shiprocketShipmentId),
	});
};
