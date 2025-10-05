import { pgTable, text, uuid } from "drizzle-orm/pg-core";
import { createdAt, id, updatedAt } from "../schemaHelper";
import { ChatSessionTable } from "./ChatSessions";
import { UserTable } from "./Users";
import { QRCodeTable } from "./QRcodes";
import { AddressTable } from "./Addresses";
import { BillingTable } from "./Billings";
import { relations } from "drizzle-orm";

export const ReturnsTable = pgTable("returns", {
	id,
	createdAt,
	updatedAt,
	chatSessionId: uuid().references(() => ChatSessionTable.id, {
		onDelete: "no action",
	}),
	ownerId: uuid().references(() => UserTable.id, {
		onDelete: "no action",
	}),
	founderId: uuid().references(() => UserTable.id, {
		onDelete: "no action",
	}),
	qrCodeId: uuid().references(() => QRCodeTable.id, {
		onDelete: "no action",
	}),
	pickupAddressId: uuid().references(() => AddressTable.id, {
		onDelete: "no action",
	}),
	dropAddressId: uuid().references(() => AddressTable.id, {
		onDelete: "no action",
	}),
	deliveryServiceName: text().notNull(),
	deliveryServiceTrackingId: text().notNull(),
	returnStatus: text().notNull().default("pending"), // pending, in_transit, delivered, cancelled
	billingId: uuid().references(() => BillingTable.id, {
		onDelete: "no action",
	}),
});

export const ReturnRelations = relations(ReturnsTable, ({ one }) => ({
	chatSession: one(ChatSessionTable, {
		fields: [ReturnsTable.chatSessionId],
		references: [ChatSessionTable.id],
	}),
	owner: one(UserTable, {
		fields: [ReturnsTable.ownerId],
		references: [UserTable.id],
	}),
	founder: one(UserTable, {
		fields: [ReturnsTable.founderId],
		references: [UserTable.id],
	}),
	qrCode: one(QRCodeTable, {
		fields: [ReturnsTable.qrCodeId],
		references: [QRCodeTable.id],
	}),
	pickupAddress: one(AddressTable, {
		fields: [ReturnsTable.pickupAddressId],
		references: [AddressTable.id],
	}),
	dropAddress: one(AddressTable, {
		fields: [ReturnsTable.dropAddressId],
		references: [AddressTable.id],
	}),
}));
