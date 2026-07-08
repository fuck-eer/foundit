import { db } from "@/drizzle/db";
import { TokenTable } from "@/drizzle/schema";
import { eq } from "drizzle-orm";

export const insertScanTokens = async (
	data: typeof TokenTable.$inferInsert
) => {
	const [newScanToken] = await db
		.insert(TokenTable)
		.values({
			...data,
			chatCreated: false,
			isUsed: false,
			createdAt: new Date(),
			updatedAt: new Date(),
		})
		.returning();

	if (newScanToken == null) throw new Error("Failed to insert scan token");
	return newScanToken;
};

export const updateScanToken = async (
	data: Partial<typeof TokenTable.$inferInsert>
) => {
	if (!data.id) throw new Error("ID is required for update");

	const [updatedScanToken] = await db
		.update(TokenTable)
		.set(data)
		.where(eq(TokenTable.id, data.id))
		.returning();

	if (updatedScanToken == null) throw new Error("Failed to update scan token");
	return updatedScanToken;
};
