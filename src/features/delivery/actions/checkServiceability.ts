"use server";

import { getCurrentUser } from "@/services/clerk";
import { checkServiceability } from "@/services/shiprocket";
import { getReturnByChatSessionId } from "../db/delivery";
import type { ServiceabilityCheckResult } from "../types/delivery";

/**
 * Check delivery serviceability between pickup (founder) and drop (owner) addresses
 */
export async function checkDeliveryServiceability(
	chatSessionId: string
): Promise<ServiceabilityCheckResult> {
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
			return { success: false, error: "Only the owner can initiate delivery" };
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
				error: "Addresses must have valid coordinates for hyperlocal delivery",
			};
		}

		// Call Shiprocket serviceability API
		const serviceabilityResult = await checkServiceability({
			pickupLatitude: pickupAddress.latitude,
			pickupLongitude: pickupAddress.longitude,
			pickupPostcode: pickupAddress.postalCode,
			deliveryLatitude: dropAddress.latitude,
			deliveryLongitude: dropAddress.longitude,
			deliveryPostcode: dropAddress.postalCode,
		});

		if (!serviceabilityResult.status || !serviceabilityResult.data?.length) {
			return {
				success: true,
				data: {
					isServiceable: false,
					couriers: [],
					pickupAddress: {
						formatted:
							pickupAddress.formattedAddress ||
							`${pickupAddress.addressLine1}, ${pickupAddress.city}`,
						postalCode: pickupAddress.postalCode,
					},
					dropAddress: {
						formatted:
							dropAddress.formattedAddress ||
							`${dropAddress.addressLine1}, ${dropAddress.city}`,
						postalCode: dropAddress.postalCode,
					},
				},
			};
		}

		return {
			success: true,
			data: {
				isServiceable: true,
				couriers: serviceabilityResult.data,
				pickupAddress: {
					formatted:
						pickupAddress.formattedAddress ||
						`${pickupAddress.addressLine1}, ${pickupAddress.city}`,
					postalCode: pickupAddress.postalCode,
				},
				dropAddress: {
					formatted:
						dropAddress.formattedAddress ||
						`${dropAddress.addressLine1}, ${dropAddress.city}`,
					postalCode: dropAddress.postalCode,
				},
			},
		};
	} catch (e) {
		const errorMessage =
			e instanceof Error ? e.message : "Failed to check serviceability";
		console.error("Serviceability check error:", e);
		return { success: false, error: errorMessage };
	}
}
