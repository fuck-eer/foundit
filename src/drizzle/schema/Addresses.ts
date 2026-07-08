import {
	boolean,
	doublePrecision,
	pgTable,
	text,
	timestamp,
	uuid,
} from "drizzle-orm/pg-core";
import { createdAt, id, updatedAt } from "../schemaHelper";
import { UserTable } from "./Users";
import { relations } from "drizzle-orm/relations";

export const AddressTable = pgTable("addresses", {
	id,
	createdAt,
	updatedAt,
	userId: uuid().references(() => UserTable.id, {
		onDelete: "cascade",
	}),
	addressLine1: text().notNull(),
	addressLine2: text(),
	city: text().notNull(),
	state: text().notNull(),
	postalCode: text().notNull(),
	country: text().notNull(),
	isDefault: boolean().default(false),
	label: text(), // e.g., Home, Work, Custom
	// Google Maps integration fields
	latitude: doublePrecision(),
	longitude: doublePrecision(),
	formattedAddress: text(), // Full formatted address from Google
	placeId: text(), // Google Place ID for reference
	// Soft delete
	deletedAt: timestamp({ withTimezone: true }),
});

export const AddressRelations = relations(AddressTable, ({ one }) => ({
	user: one(UserTable, {
		fields: [AddressTable.userId],
		references: [UserTable.id],
	}),
}));
