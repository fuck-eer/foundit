import { db } from "@/drizzle/db";
import { ChatSessionTable, type ChatStep } from "@/drizzle/schema";
import { revalidateChatSessionCache } from "./cache";
import { eq } from "drizzle-orm";

export const createChatSession = async (
	data: typeof ChatSessionTable.$inferInsert
) => {
	const [newSession] = await db
		.insert(ChatSessionTable)
		.values(data)
		.returning();
	if (newSession == null) throw new Error("Failed to create chat session");
	revalidateChatSessionCache(newSession.id, newSession.founderId!);
	return newSession;
};

export const updateChatSession = async (
	data: Partial<typeof ChatSessionTable.$inferInsert>,
	userId: string
) => {
	if (!data.id) throw new Error("ID is required for update");
	const [updatedSession] = await db
		.update(ChatSessionTable)
		.set(data)
		.where(eq(ChatSessionTable.id, data.id))
		.returning();
	if (updatedSession == null) throw new Error("Failed to update chat session");
	revalidateChatSessionCache(updatedSession.id, userId);
	return updatedSession;
};

/**
 * Update the currentStep of a chat session
 */
export const updateChatStep = async (
	chatSessionId: string,
	newStep: ChatStep,
	userId: string
) => {
	const [updatedSession] = await db
		.update(ChatSessionTable)
		.set({ currentStep: newStep })
		.where(eq(ChatSessionTable.id, chatSessionId))
		.returning();

	if (updatedSession == null) throw new Error("Failed to update chat step");
	revalidateChatSessionCache(chatSessionId, userId);
	return updatedSession;
};

/**
 * Get a chat session by ID with all related data
 */
export const getChatSessionById = async (chatSessionId: string) => {
	const session = await db.query.ChatSessionTable.findFirst({
		where: eq(ChatSessionTable.id, chatSessionId),
		with: {
			owner: true,
			founder: true,
			token: {
				with: {
					qrcode: true,
				},
			},
			messages: {
				orderBy: (messages, { asc }) => [asc(messages.createdAt)],
			},
		},
	});
	return session;
};

/**
 * Get chat session with current step for validation
 */
export const getChatSessionWithStep = async (chatSessionId: string) => {
	const session = await db.query.ChatSessionTable.findFirst({
		where: eq(ChatSessionTable.id, chatSessionId),
		columns: {
			id: true,
			currentStep: true,
			ownerId: true,
			founderId: true,
			status: true,
			tokenId: true,
		},
	});
	return session;
};

/**
 * Get chat session with token and qrCode for return creation
 */
export const getChatSessionWithToken = async (chatSessionId: string) => {
	const session = await db.query.ChatSessionTable.findFirst({
		where: eq(ChatSessionTable.id, chatSessionId),
		columns: {
			id: true,
			ownerId: true,
			founderId: true,
			tokenId: true,
		},
		with: {
			token: {
				columns: {
					id: true,
					qrCode: true,
				},
			},
		},
	});
	return session;
};
