import { db } from "@/drizzle/db";
import { MessageTable } from "@/drizzle/schema";
import { revalidateMessageCache } from "./cache";

export const addMessageToSession = async (
	data: typeof MessageTable.$inferInsert
) => {
	// Implementation to add a message to the chat session
	const [newMessage] = await db.insert(MessageTable).values(data).returning();
	if (newMessage == null)
		throw new Error("Failed to add message to chat session");
	revalidateMessageCache(data.chatSessionId!);
	return newMessage;
};

/**
 * Insert a system-generated message into a chat session
 */
export const insertSystemMessage = async (
	chatSessionId: string,
	messageText: string
) => {
	const [newMessage] = await db
		.insert(MessageTable)
		.values({
			chatSessionId,
			messageText,
			messageType: "system",
			senderId: null,
		})
		.returning();

	if (newMessage == null) throw new Error("Failed to insert system message");
	revalidateMessageCache(chatSessionId);
	return newMessage;
};

/**
 * Insert a user action message (when user selects an option)
 */
export const insertUserActionMessage = async (
	chatSessionId: string,
	senderId: string,
	messageText: string,
	actionType: string,
	actionPayload?: Record<string, unknown>
) => {
	const [newMessage] = await db
		.insert(MessageTable)
		.values({
			chatSessionId,
			senderId,
			messageText,
			messageType: "user_action",
			actionType,
			actionPayload,
		})
		.returning();

	if (newMessage == null)
		throw new Error("Failed to insert user action message");
	revalidateMessageCache(chatSessionId);
	return newMessage;
};
