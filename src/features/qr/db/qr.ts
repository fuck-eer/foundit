import { db } from "@/drizzle/db";
import { QRCodeTable } from "@/drizzle/schema";
import { and, eq } from "drizzle-orm";
import { revalidateQrCache } from "./cache";

export const insertQr = async (data: typeof QRCodeTable.$inferInsert) => {
	const [newQr] = await db.insert(QRCodeTable).values(data).returning();

	if (newQr == null) throw new Error("Failed to insert qr");
	revalidateQrCache(newQr.id, newQr.userId!);

	return newQr;
};

export const updateQr = async (
	data: Partial<typeof QRCodeTable.$inferInsert>
) => {
	if (!data.id) throw new Error("ID is required for update");

	const [updatedQr] = await db
		.update(QRCodeTable)
		.set(data)
		.where(
			and(eq(QRCodeTable.userId, data.userId!), eq(QRCodeTable.id, data.id))
		)
		.returning();

	if (updatedQr == null) throw new Error("Failed to update qr");
	revalidateQrCache(updatedQr.id, updatedQr.userId!);
	return updatedQr;
};

export const deleteQr = async ({
	id,
	userId,
}: {
	id: string;
	userId: string;
}) => {
	const [deletedQr] = await db
		.update(QRCodeTable)
		.set({ isActive: false })
		.where(and(eq(QRCodeTable.userId, userId), eq(QRCodeTable.id, id)))
		.returning();

	if (deletedQr == null) throw new Error("Failed to delete qr");
	revalidateQrCache(deletedQr.id, deletedQr.userId!);
	return deletedQr;
};
