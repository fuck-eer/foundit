"use server";

import { getCurrentUser } from "@/services/clerk";
import {
	createOrder,
	assignAWB,
	generateShiprocketOrderId,
	formatShiprocketDate,
} from "@/services/shiprocket";
import { db } from "@/drizzle/db";
import { ChatSessionTable, MessageTable } from "@/drizzle/schema";
import { eq } from "drizzle-orm";
import { revalidateTag } from "next/cache";
import {
	getReturnByChatSessionId,
	updateReturnWithShiprocketOrder,
	updateReturnWithAWB,
} from "../db/delivery";
import type { ConfirmDeliveryResult } from "../types/delivery";
import { getIdTag } from "@/lib/dataCache";

/**
 * Confirm delivery and create Shiprocket order
 */
export async function confirmAndCreateDeliveryOrder(
	chatSessionId: string,
	paymentMethod: "card" | "upi" = "upi",
): Promise<ConfirmDeliveryResult> {
	try {
		// Verify user is authenticated
		const userData = await getCurrentUser();
		if (userData.userId == null) {
			return { success: false, error: "Unauthorized" };
		}

		// Get return record with addresses
		const returnRecord = await getReturnByChatSessionId(chatSessionId);
		if (!returnRecord) {
			return { success: false, error: "Return record not found" };
		}

		// Verify user is the owner of this return
		if (returnRecord.ownerId !== userData.userId) {
			return { success: false, error: "Only the owner can confirm delivery" };
		}

		// Prevent duplicate orders - check if order already exists
		if (returnRecord.shiprocketOrderId) {
			return {
				success: true,
				orderId: returnRecord.shiprocketOrderId,
				shipmentId: returnRecord.shiprocketShipmentId || undefined,
				awbNumber: returnRecord.awbNumber || undefined,
			};
		}

		// Check if both addresses are set
		const pickupAddress = returnRecord.pickupAddress;
		const dropAddress = returnRecord.dropAddress;

		if (!pickupAddress || !dropAddress) {
			return {
				success: false,
				error: "Both pickup and drop addresses are required",
			};
		}

		// Check if addresses have coordinates
		if (
			!pickupAddress.latitude ||
			!pickupAddress.longitude ||
			!dropAddress.latitude ||
			!dropAddress.longitude
		) {
			return {
				success: false,
				error: "Addresses must have valid coordinates",
			};
		}

		// Get owner and founder info
		const owner = returnRecord.owner;
		const founder = returnRecord.founder;

		if (!owner || !founder) {
			return { success: false, error: "Owner or founder information missing" };
		}

		// Generate unique order ID
		const orderId = generateShiprocketOrderId(returnRecord.id);

		// Create order in Shiprocket
		// Note: For hyperlocal, billing/shipping fields are for invoice/documentation
		// Actual physical pickup/delivery is controlled by coordinates
		const orderResponse = await createOrder({
			orderId,
			orderDate: formatShiprocketDate(),
			pickupLocation: "DefaultOfficeAddressForRTO", // Static dashboard reference (for RTO only)
			// Billing = Owner (who pays for delivery)
			billingCustomerName: owner.username,
			billingAddress: dropAddress.addressLine1,
			billingAddress2: dropAddress.addressLine2 || "",
			billingCity: dropAddress.city,
			billingPincode: dropAddress.postalCode,
			billingState: dropAddress.state,
			billingCountry: dropAddress.country,
			billingEmail: owner.email,
			billingPhone: owner.phoneNo || "",
			// Shipping = Owner's delivery address (where package goes)
			shippingIsBilling: true, // Same as billing since owner receives the item
			shippingCustomerName: owner.username,
			shippingAddress: dropAddress.addressLine1,
			shippingAddress2: dropAddress.addressLine2 || "",
			shippingCity: dropAddress.city,
			shippingPincode: dropAddress.postalCode,
			shippingState: dropAddress.state,
			shippingCountry: dropAddress.country,
			shippingEmail: owner.email,
			shippingPhone: owner.phoneNo || "",
			orderItems: [
				{
					name: "Lost Item Return",
					sku: `RETURN-${returnRecord.id.slice(0, 8)}`,
					units: 1,
					selling_price: 500, // Generic value as discussed
				},
			],
			paymentMethod: "Prepaid",
			subTotal: 500,
			weight: 0.5, // Default weight in kg
			// Coordinates control actual physical movement (hyperlocal override)
			pickupLatitude: pickupAddress.latitude, // Founder's location (physical pickup)
			pickupLongitude: pickupAddress.longitude,
			deliveryLatitude: dropAddress.latitude, // Owner's location (physical delivery)
			deliveryLongitude: dropAddress.longitude,
		});

		// Update return record with Shiprocket order details
		await updateReturnWithShiprocketOrder({
			returnId: returnRecord.id,
			shiprocketOrderId: String(orderResponse.order_id),
			shiprocketShipmentId: String(orderResponse.shipment_id),
		});

		// Try to assign AWB (request rider)
		let awbNumber: string | undefined;
		try {
			const awbResponse = await assignAWB(String(orderResponse.shipment_id));
			if (awbResponse.awb_assign_status === 1) {
				awbNumber = awbResponse.response.data.awb_code;
				await updateReturnWithAWB({
					returnId: returnRecord.id,
					awbNumber,
				});
			}
		} catch (awbError) {
			// AWB assignment can fail initially, will be retried by Shiprocket
			console.warn("Initial AWB assignment failed:", awbError);
		}

		// Update chat session step to return_initiated
		await db
			.update(ChatSessionTable)
			.set({
				currentStep: "return_initiated",
			})
			.where(eq(ChatSessionTable.id, chatSessionId));

		// Insert system message about delivery
		await db.insert(MessageTable).values({
			chatSessionId,
			senderId: userData.userId,
			messageText: awbNumber
				? `✅ Delivery has been initiated! Your tracking number is: ${awbNumber}. A rider will pick up the item soon.`
				: `✅ Delivery has been initiated! A rider will be assigned shortly. You will receive tracking updates.`,
			messageType: "system",
			actionType: "delivery_initiated",
			actionPayload: {
				orderId: String(orderResponse.order_id),
				shipmentId: String(orderResponse.shipment_id),
				awbNumber,
			},
		});

		// Revalidate cache
		revalidateTag(getIdTag("chatSessions", chatSessionId));
		revalidateTag(getIdTag("messages", chatSessionId));

		return {
			success: true,
			orderId: String(orderResponse.order_id),
			shipmentId: String(orderResponse.shipment_id),
			awbNumber,
		};
	} catch (e) {
		const errorMessage =
			e instanceof Error ? e.message : "Failed to create delivery order";
		console.error("Delivery order creation error:", e);
		return { success: false, error: errorMessage };
	}
}
