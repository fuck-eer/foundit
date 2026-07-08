import { index, pgEnum, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { createdAt, id, updatedAt } from "../schemaHelper";
import { ChatSessionTable } from "./ChatSessions";
import { UserTable } from "./Users";
import { QRCodeTable } from "./QRcodes";
import { AddressTable } from "./Addresses";
import { BillingTable } from "./Billings";
import { relations } from "drizzle-orm";

// Return status enum for lifecycle tracking
export const ReturnStatuses = [
	"pending",
	"addresses_collected",
	"delivery_initiated",
	"in_transit",
	"delivered",
	"completed",
	"cancelled",
] as const;
export type ReturnStatus = (typeof ReturnStatuses)[number];
export const returnStatusEnum = pgEnum("return_status", ReturnStatuses);

export const ReturnsTable = pgTable(
	"returns",
	{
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
		deliveryServiceName: text(), // Filled when delivery is initiated
		deliveryServiceTrackingId: text(), // Filled when delivery is initiated
		returnStatus: returnStatusEnum().default("pending").notNull(),
		billingId: uuid().references(() => BillingTable.id, {
			onDelete: "no action",
		}),
		// Shiprocket integration fields
		awbNumber: text(), // Shiprocket AWB number (once assigned)
		shiprocketOrderId: text(), // Shiprocket order_id from create order API
		shiprocketShipmentId: text(), // Shiprocket shipment_id from create order API
	},
	(table) => [
		// Index for fast webhook lookups by Shiprocket shipment ID
		index("returns_shiprocket_shipment_id_idx").on(table.shiprocketShipmentId),
	],
);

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
	billing: one(BillingTable, {
		fields: [ReturnsTable.billingId],
		references: [BillingTable.id],
	}),
}));
