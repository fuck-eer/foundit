import { db } from "@/drizzle/db";
import { ReturnsTable, type ReturnStatus } from "@/drizzle/schema";
import { eq } from "drizzle-orm";
import {
	revalidateReturnCache,
	getReturnChatSessionTag,
	getReturnOwnerTag,
	getReturnFounderTag,
} from "./cache";
import { cacheTag } from "next/dist/server/use-cache/cache-tag";

// Types
type ReturnInsert = typeof ReturnsTable.$inferInsert;
type ReturnSelect = typeof ReturnsTable.$inferSelect;

/**
 * Create a new return record
 */
export const createReturn = async (
	data: Omit<ReturnInsert, "id" | "createdAt" | "updatedAt">
): Promise<ReturnSelect> => {
	const [newReturn] = await db.insert(ReturnsTable).values(data).returning();

	if (newReturn == null) {
		throw new Error("Failed to create return record");
	}

	revalidateReturnCache({
		id: newReturn.id,
		ownerId: newReturn.ownerId,
		founderId: newReturn.founderId,
		chatSessionId: newReturn.chatSessionId,
	});

	return newReturn;
};

/**
 * Update a return record by ID
 */
export const updateReturn = async (
	id: string,
	data: Partial<ReturnInsert>
): Promise<ReturnSelect> => {
	const [updatedReturn] = await db
		.update(ReturnsTable)
		.set(data)
		.where(eq(ReturnsTable.id, id))
		.returning();

	if (updatedReturn == null) {
		throw new Error("Failed to update return record");
	}

	revalidateReturnCache({
		id: updatedReturn.id,
		ownerId: updatedReturn.ownerId,
		founderId: updatedReturn.founderId,
		chatSessionId: updatedReturn.chatSessionId,
	});

	return updatedReturn;
};

/**
 * Get return record by chat session ID
 */
export const getReturnByChatSessionId = async (
	chatSessionId: string
): Promise<ReturnSelect | undefined> => {
	"use cache";
	cacheTag(getReturnChatSessionTag(chatSessionId));

	return db.query.ReturnsTable.findFirst({
		where: eq(ReturnsTable.chatSessionId, chatSessionId),
	});
};

/**
 * Get return record by ID with relations
 */
export const getReturnById = async (
	id: string
): Promise<ReturnSelect | undefined> => {
	return db.query.ReturnsTable.findFirst({
		where: eq(ReturnsTable.id, id),
		with: {
			chatSession: true,
			owner: true,
			founder: true,
			qrCode: true,
			pickupAddress: true,
			dropAddress: true,
		},
	});
};

/**
 * Get all returns for an owner
 */
export const getReturnsByOwnerId = async (
	ownerId: string
): Promise<ReturnSelect[]> => {
	"use cache";
	cacheTag(getReturnOwnerTag(ownerId));

	return db.query.ReturnsTable.findMany({
		where: eq(ReturnsTable.ownerId, ownerId),
		orderBy: (returns, { desc }) => [desc(returns.createdAt)],
	});
};

/**
 * Get all returns for a founder
 */
export const getReturnsByFounderId = async (
	founderId: string
): Promise<ReturnSelect[]> => {
	"use cache";
	cacheTag(getReturnFounderTag(founderId));

	return db.query.ReturnsTable.findMany({
		where: eq(ReturnsTable.founderId, founderId),
		orderBy: (returns, { desc }) => [desc(returns.createdAt)],
	});
};

/**
 * Update pickup address for a return (when founder selects address)
 */
export const updateReturnPickupAddress = async (
	chatSessionId: string,
	pickupAddressId: string
): Promise<ReturnSelect> => {
	const existingReturn = await db.query.ReturnsTable.findFirst({
		where: eq(ReturnsTable.chatSessionId, chatSessionId),
	});

	if (!existingReturn) {
		throw new Error("Return record not found for this chat session");
	}

	const [updatedReturn] = await db
		.update(ReturnsTable)
		.set({ pickupAddressId })
		.where(eq(ReturnsTable.id, existingReturn.id))
		.returning();

	if (updatedReturn == null) {
		throw new Error("Failed to update pickup address");
	}

	revalidateReturnCache({
		id: updatedReturn.id,
		ownerId: updatedReturn.ownerId,
		founderId: updatedReturn.founderId,
		chatSessionId: updatedReturn.chatSessionId,
	});

	return updatedReturn;
};

/**
 * Update drop address for a return (when owner selects address)
 * Also updates status to "addresses_collected"
 */
export const updateReturnDropAddress = async (
	chatSessionId: string,
	dropAddressId: string
): Promise<ReturnSelect> => {
	const existingReturn = await db.query.ReturnsTable.findFirst({
		where: eq(ReturnsTable.chatSessionId, chatSessionId),
	});

	if (!existingReturn) {
		throw new Error("Return record not found for this chat session");
	}

	const [updatedReturn] = await db
		.update(ReturnsTable)
		.set({
			dropAddressId,
			returnStatus: "addresses_collected",
		})
		.where(eq(ReturnsTable.id, existingReturn.id))
		.returning();

	if (updatedReturn == null) {
		throw new Error("Failed to update drop address");
	}

	revalidateReturnCache({
		id: updatedReturn.id,
		ownerId: updatedReturn.ownerId,
		founderId: updatedReturn.founderId,
		chatSessionId: updatedReturn.chatSessionId,
	});

	return updatedReturn;
};

/**
 * Update return status
 */
export const updateReturnStatus = async (
	chatSessionId: string,
	returnStatus: ReturnStatus
): Promise<ReturnSelect> => {
	const existingReturn = await db.query.ReturnsTable.findFirst({
		where: eq(ReturnsTable.chatSessionId, chatSessionId),
	});

	if (!existingReturn) {
		throw new Error("Return record not found for this chat session");
	}

	const [updatedReturn] = await db
		.update(ReturnsTable)
		.set({ returnStatus })
		.where(eq(ReturnsTable.id, existingReturn.id))
		.returning();

	if (updatedReturn == null) {
		throw new Error("Failed to update return status");
	}

	revalidateReturnCache({
		id: updatedReturn.id,
		ownerId: updatedReturn.ownerId,
		founderId: updatedReturn.founderId,
		chatSessionId: updatedReturn.chatSessionId,
	});

	return updatedReturn;
};
