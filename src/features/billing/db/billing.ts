import { db } from "@/drizzle/db";
import { BillingTable } from "@/drizzle/schema";
import { and, eq } from "drizzle-orm";
import { revalidateBillingCache } from "./cache";

export const createBillingRecord = async (
	data: typeof BillingTable.$inferInsert,
) => {
	const [newBilling] = await db.insert(BillingTable).values(data).returning();
	if (newBilling == null) throw new Error("Failed to create billing record");
	revalidateBillingCache(
		newBilling.id,
		newBilling.ownerId!,
		newBilling.founderId!,
	);
	return newBilling;
};

export const updateBillingRecord = async (
	data: Partial<typeof BillingTable.$inferInsert>,
	userId: string,
) => {
	if (!data.id) throw new Error("BillingID is required for update");
	if (!userId) throw new Error("ownerID is required for update");

	const [updatedBilling] = await db
		.update(BillingTable)
		.set(data)
		.where(and(eq(BillingTable.id, data.id), eq(BillingTable.ownerId, userId)))
		.returning();
	if (updatedBilling == null)
		throw new Error("Failed to update billing record");
	revalidateBillingCache(
		updatedBilling.id,
		updatedBilling.ownerId!,
		updatedBilling.founderId!,
	);
	return updatedBilling;
};
