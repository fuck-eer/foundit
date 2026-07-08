import { PaymentMode, paymentMode } from "./../../../drizzle/schema/Billings";
import {
	getReturnByChatSessionId,
	updateReturn,
} from "@/features/returns/db/returns";
import { getCurrentUser } from "@/services/clerk";
import { createBillingRecord } from "../db/billing";
import { success } from "zod";

export const calculateTax = (amount: number): number => {
	// For simplicity, using a flat 18% GST rate
	return parseFloat((amount * 0.18).toFixed(2));
};

export const createBilling = async ({
	deliveryCharge,
	rewardAmount,
	paymentMethod = "upi",
	chatSessionId,
}: {
	deliveryCharge: number;
	paymentMethod?: PaymentMode;
	rewardAmount: number;
	chatSessionId: string;
}) => {
	try {
		const userData = await getCurrentUser();
		if (userData.userId == null) {
			return userData.redirectToSignIn();
		}
		const returnRecord = await getReturnByChatSessionId(chatSessionId);
		if (!returnRecord) {
			throw new Error("Return record not found for chat session");
		}

		const billingData = {
			ownerId: returnRecord.ownerId!,
			founderId: returnRecord.founderId!,
			deliveryCharge,
			rewardAmount,
			paymentMethod,
			platformFee: 4, // Flat platform fee
			tax: calculateTax(deliveryCharge + rewardAmount + 4),
		};

		const newBilling = await createBillingRecord(billingData);
		if (!newBilling.id) {
			throw new Error("Failed to create billing record");
		}

		//update return record with billing ID
		await updateReturn(returnRecord.id, { billingId: newBilling.id });

		return {
			success: true,
			id: newBilling.id,
			returnId: returnRecord.id,
			totalPayable:
				deliveryCharge +
				rewardAmount +
				4 +
				calculateTax(deliveryCharge + rewardAmount + 4),
		};
	} catch (e) {
		const errorMessage = e instanceof Error ? e.message : "Unknown error";
		return { success: false, error: errorMessage };
	}
};
