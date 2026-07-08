"use server";
import { updateScanTokenUsage } from "@/features/scanTokens/actions/scanActions";
import { createChatSession } from "../db/chatSession";
import { redirect } from "next/navigation";
import {
	insertSystemMessage,
	insertUserActionMessage,
} from "@/features/messages/db/messages";
import { getSystemMessage } from "../config/flowTemplates";

export const createNewChatSession = async (data: {
	tokenId: string;
	ownerId: string;
	userId: string;
}) => {
	if (!data.userId) {
		return redirect("/signin");
	}
	const tokenId = data.tokenId;
	if (!tokenId) {
		throw new Error("Token ID is required to create a chat session");
	}

	if (!data?.ownerId) {
		throw new Error("Owner ID not found for the provided token");
	}

	// Create chat session with initial step
	const newSession = await createChatSession({
		ownerId: data.ownerId!,
		founderId: data.userId,
		tokenId,
		currentStep: "awaiting_owner_response",
		createdAt: new Date(),
		updatedAt: new Date(),
	});

	if (newSession.id) {
		const updatedToken = await updateScanTokenUsage({
			tokenId: data.tokenId,
			data: {
				isUsed: true,
			},
		});

		// Insert system message for initial step
		const systemMessageText = getSystemMessage("awaiting_owner_response");
		const newMessage = await insertUserActionMessage(
			newSession.id,
			data.userId!,
			systemMessageText,
			"system_message",
			undefined
		);

		if (updatedToken.id && newMessage.id) {
			return redirect(`/chats/${newSession.id}`);
		}
	}

	return newSession;
};

export const updateExistingChatSession = async (data: {
	sessionId: string;
	userId: string;
}) => {
	console.log("Updating chat session with data:", data);
};
