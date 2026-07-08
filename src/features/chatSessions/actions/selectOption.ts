"use server";
import { getCurrentUser } from "@/services/clerk";
import {
	getSystemMessage,
	isValidOption,
	getNextStep,
	getOptionByKey,
	shouldCreateReturnRecord,
	type TargetRole,
} from "../config/flowTemplates";
import {
	getChatSessionWithStep,
	getChatSessionWithToken,
	updateChatStep,
} from "../db/chatSession";
import {
	insertSystemMessage,
	insertUserActionMessage,
} from "@/features/messages/db/messages";
import { revalidatePath } from "next/cache";
import type { ChatStep } from "@/drizzle/schema/ChatSessions";
import {
	createReturn,
	updateReturnPickupAddress,
	updateReturnDropAddress,
} from "@/features/returns/db/returns";

interface SelectOptionPayload {
	addressId?: string;
}

interface SelectOptionResult {
	success: boolean;
	error?: string;
	newStep?: ChatStep;
}

/**
 * Handle user selection of a chat option
 */
export async function selectChatOption(
	chatSessionId: string,
	optionKey: string,
	payload?: SelectOptionPayload
): Promise<SelectOptionResult> {
	try {
		// 1. Validate user is authenticated
		const { userId } = await getCurrentUser();
		if (!userId) {
			return { success: false, error: "User not authenticated" };
		}

		// 2. Get current chat session state
		const chatSession = await getChatSessionWithStep(chatSessionId);
		if (!chatSession) {
			return { success: false, error: "Chat session not found" };
		}

		// 3. Determine user role (owner vs founder)
		let userRole: TargetRole;
		if (userId === chatSession.ownerId) {
			userRole = "owner";
		} else if (userId === chatSession.founderId) {
			userRole = "founder";
		} else {
			return { success: false, error: "User is not part of this chat" };
		}

		// 4. Validate option is valid for current step and role
		const currentStep = chatSession.currentStep;
		if (!isValidOption(currentStep, userRole, optionKey)) {
			return {
				success: false,
				error: "Invalid option for current step or role",
			};
		}

		// 5. Get the option configuration
		const option = getOptionByKey(currentStep, optionKey);
		if (!option) {
			return { success: false, error: "Option not found" };
		}

		// 6. Insert user action message
		await insertUserActionMessage(
			chatSessionId,
			userId,
			option.label,
			optionKey,
			payload as Record<string, unknown> | undefined
		);

		// 7. Get next step
		const nextStep = getNextStep(currentStep, optionKey);
		if (!nextStep) {
			return { success: false, error: "No next step defined for this option" };
		}

		// 8. Update chat session step
		await updateChatStep(chatSessionId, nextStep, userId);

		// 9. Insert system message for the next step
		const systemMessage = getSystemMessage(nextStep);
		await insertSystemMessage(chatSessionId, systemMessage);

		// 10. Handle special cases - Create Return record when transitioning to awaiting_founder_address
		if (shouldCreateReturnRecord(nextStep)) {
			try {
				// Get chat session with token to retrieve qrCodeId
				const sessionWithToken = await getChatSessionWithToken(chatSessionId);
				if (sessionWithToken?.token?.qrCode) {
					await createReturn({
						chatSessionId,
						ownerId: chatSession.ownerId,
						founderId: chatSession.founderId,
						qrCodeId: sessionWithToken.token.qrCode,
						returnStatus: "pending",
					});
				} else {
					console.error(
						"Could not create return record: QR code not found for token"
					);
				}
			} catch (error) {
				console.error("Error creating return record:", error);
				// Don't fail the whole operation if return creation fails
			}
		}

		// 11. Revalidate the chat page
		revalidatePath(`/chats/${chatSessionId}`);

		return { success: true, newStep: nextStep };
	} catch (error) {
		console.error("Error selecting chat option:", error);
		return {
			success: false,
			error: error instanceof Error ? error.message : "Unknown error occurred",
		};
	}
}

/**
 * Handle address selection for founder or owner
 */
export async function selectAddress(
	chatSessionId: string,
	addressId: string
): Promise<SelectOptionResult> {
	try {
		// 1. Validate user is authenticated
		const { userId } = await getCurrentUser();
		if (!userId) {
			return { success: false, error: "User not authenticated" };
		}

		// 2. Get current chat session state
		const chatSession = await getChatSessionWithStep(chatSessionId);
		if (!chatSession) {
			return { success: false, error: "Chat session not found" };
		}

		// 3. Determine user role
		let userRole: TargetRole;
		if (userId === chatSession.ownerId) {
			userRole = "owner";
		} else if (userId === chatSession.founderId) {
			userRole = "founder";
		} else {
			return { success: false, error: "User is not part of this chat" };
		}

		const currentStep = chatSession.currentStep;

		// 4. Validate this is an address selection step for this role
		if (currentStep === "awaiting_founder_address" && userRole !== "founder") {
			return {
				success: false,
				error: "Only founder can select address at this step",
			};
		}
		if (currentStep === "awaiting_owner_address" && userRole !== "owner") {
			return {
				success: false,
				error: "Only owner can select address at this step",
			};
		}

		// 5. Determine next step based on current step
		let nextStep: ChatStep;
		if (currentStep === "awaiting_founder_address") {
			nextStep = "awaiting_owner_address";
		} else if (currentStep === "awaiting_owner_address") {
			nextStep = "initiate_delivery";
		} else {
			return { success: false, error: "Invalid step for address selection" };
		}

		// 6. Insert user action message for address selection
		await insertUserActionMessage(
			chatSessionId,
			userId,
			userRole === "founder"
				? "I have selected the pickup address, Please initiate the delivery for your item"
				: "Thanks, I have also selected the drop address and will be initiating the delivery process soon.",
			"select_address",
			{ addressId }
		);

		// 7. Update chat session step
		await updateChatStep(chatSessionId, nextStep, userId);

		// 8. Insert system message for the next step
		const systemMessage = getSystemMessage(nextStep);
		await insertSystemMessage(chatSessionId, systemMessage);

		// 9. Update Return record with the selected address
		try {
			if (currentStep === "awaiting_founder_address") {
				// Founder selected pickup address
				await updateReturnPickupAddress(chatSessionId, addressId);
			} else if (currentStep === "awaiting_owner_address") {
				// Owner selected drop address - also updates status to "addresses_collected"
				await updateReturnDropAddress(chatSessionId, addressId);
			}
		} catch (error) {
			console.error("Error updating return address:", error);
			// Don't fail the whole operation if address update fails
		}

		// 10. Revalidate the chat page
		revalidatePath(`/chats/${chatSessionId}`);

		return { success: true, newStep: nextStep };
	} catch (error) {
		console.error("Error selecting address:", error);
		return {
			success: false,
			error: error instanceof Error ? error.message : "Unknown error occurred",
		};
	}
}
