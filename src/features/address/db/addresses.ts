import { db } from "@/drizzle/db";
import { AddressTable } from "@/drizzle/schema";
import { revalidateAddressCache } from "./cache";
import { and, eq, isNull, count } from "drizzle-orm";
import { cacheTag } from "next/dist/server/use-cache/cache-tag";
import { getAddressByUserTag, getAddressIdTag } from "./cache";

// Max addresses per user
const MAX_ADDRESSES_PER_USER = 10;

// ============ QUERIES ============

/**
 * Get all active (non-deleted) addresses for a user
 */
export const getUserAddresses = async (userId: string) => {
	"use cache";
	cacheTag(getAddressByUserTag(userId));

	return db.query.AddressTable.findMany({
		where: and(eq(AddressTable.userId, userId), isNull(AddressTable.deletedAt)),
		orderBy: (addresses, { desc }) => [
			desc(addresses.isDefault),
			desc(addresses.createdAt),
		],
	});
};

/**
 * Get a single address by ID (only if not deleted)
 */
export const getAddressById = async (id: string, userId: string) => {
	"use cache";
	cacheTag(getAddressIdTag(id));

	return db.query.AddressTable.findFirst({
		where: and(
			eq(AddressTable.id, id),
			eq(AddressTable.userId, userId),
			isNull(AddressTable.deletedAt)
		),
	});
};

/**
 * Get count of active addresses for a user
 */
export const getUserAddressCount = async (userId: string) => {
	const result = await db
		.select({ count: count() })
		.from(AddressTable)
		.where(
			and(eq(AddressTable.userId, userId), isNull(AddressTable.deletedAt))
		);
	return result[0]?.count ?? 0;
};

/**
 * Get the default address for a user
 */
export const getDefaultAddress = async (userId: string) => {
	"use cache";
	cacheTag(getAddressByUserTag(userId));

	return db.query.AddressTable.findFirst({
		where: and(
			eq(AddressTable.userId, userId),
			eq(AddressTable.isDefault, true),
			isNull(AddressTable.deletedAt)
		),
	});
};

// ============ MUTATIONS ============

/**
 * Add a new address
 */
export const addAddress = async (data: typeof AddressTable.$inferInsert) => {
	// Check address limit
	const currentCount = await getUserAddressCount(data.userId!);
	if (currentCount >= MAX_ADDRESSES_PER_USER) {
		throw new Error(`Maximum of ${MAX_ADDRESSES_PER_USER} addresses allowed`);
	}

	// If this is set as default, unset other defaults first
	if (data.isDefault) {
		await db
			.update(AddressTable)
			.set({ isDefault: false })
			.where(
				and(
					eq(AddressTable.userId, data.userId!),
					eq(AddressTable.isDefault, true),
					isNull(AddressTable.deletedAt)
				)
			);
	}

	const [newAddress] = await db.insert(AddressTable).values(data).returning();
	if (newAddress == null) throw new Error("Failed to add address");
	revalidateAddressCache(newAddress.id, newAddress.userId!);
	return newAddress;
};

/**
 * Update an existing address
 */
export const updateAddress = async (
	data: Partial<typeof AddressTable.$inferInsert> & {
		id: string;
		userId: string;
	}
) => {
	// If setting as default, unset other defaults first
	if (data.isDefault) {
		await db
			.update(AddressTable)
			.set({ isDefault: false })
			.where(
				and(
					eq(AddressTable.userId, data.userId),
					eq(AddressTable.isDefault, true),
					isNull(AddressTable.deletedAt)
				)
			);
	}

	const [updatedAddress] = await db
		.update(AddressTable)
		.set({ ...data, updatedAt: new Date() })
		.where(
			and(
				eq(AddressTable.userId, data.userId),
				eq(AddressTable.id, data.id),
				isNull(AddressTable.deletedAt)
			)
		)
		.returning();
	if (updatedAddress == null) throw new Error("Failed to update address");
	revalidateAddressCache(updatedAddress.id, updatedAddress.userId!);
	return updatedAddress;
};

/**
 * Soft delete an address (marks as deleted, doesn't remove from DB)
 */
export const deleteAddress = async ({
	id,
	userId,
}: {
	id: string;
	userId: string;
}) => {
	const [deletedAddress] = await db
		.update(AddressTable)
		.set({ deletedAt: new Date(), isDefault: false })
		.where(
			and(
				eq(AddressTable.userId, userId),
				eq(AddressTable.id, id),
				isNull(AddressTable.deletedAt)
			)
		)
		.returning();
	if (deletedAddress == null) throw new Error("Failed to delete address");
	revalidateAddressCache(deletedAddress.id, deletedAddress.userId!);
	return deletedAddress;
};

/**
 * Set an address as default (unsets other defaults)
 */
export const setDefaultAddress = async ({
	id,
	userId,
}: {
	id: string;
	userId: string;
}) => {
	// Unset current default
	await db
		.update(AddressTable)
		.set({ isDefault: false })
		.where(
			and(
				eq(AddressTable.userId, userId),
				eq(AddressTable.isDefault, true),
				isNull(AddressTable.deletedAt)
			)
		);

	// Set new default
	const [updatedAddress] = await db
		.update(AddressTable)
		.set({ isDefault: true, updatedAt: new Date() })
		.where(
			and(
				eq(AddressTable.userId, userId),
				eq(AddressTable.id, id),
				isNull(AddressTable.deletedAt)
			)
		)
		.returning();
	if (updatedAddress == null) throw new Error("Failed to set default address");
	revalidateAddressCache(updatedAddress.id, updatedAddress.userId!);
	return updatedAddress;
};
