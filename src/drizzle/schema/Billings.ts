import { pgEnum, pgTable, real, text, uuid } from "drizzle-orm/pg-core";
import { createdAt, id, updatedAt } from "../schemaHelper";
import { UserTable } from "./Users";
import { relations } from "drizzle-orm";
import { ReturnsTable } from "./Returns";

export const paymentStatus = ["paid", "pending", "failed"] as const;
export type PaymentStatus = (typeof paymentStatus)[number];
export const paymentStatusEnum = pgEnum("PaymentStatusEnum", paymentStatus);

export const paymentMode = ["card", "upi"] as const;
export type PaymentMode = (typeof paymentMode)[number];
export const paymentModeEnum = pgEnum("PaymentModeEnum", paymentMode);

export const BillingTable = pgTable("billings", {
	id,
	createdAt,
	updatedAt,
	ownerId: uuid().references(() => UserTable.id, { onDelete: "no action" }),
	founderId: uuid().references(() => UserTable.id, { onDelete: "no action" }),
	deliveryCharge: real().default(30).notNull(),
	platformFee: real().default(4).notNull(),
	tax: real().default(0).notNull(),
	rewardAmount: real().default(50).notNull(),
	paymentMethod: paymentModeEnum().default("upi").notNull(),
	paymentStatus: paymentStatusEnum().default("pending").notNull(),
	transactionId: text().unique(),
});

export const BillingRelations = relations(BillingTable, ({ one }) => ({
	owner: one(UserTable, {
		fields: [BillingTable.ownerId],
		references: [UserTable.id],
	}),
	founder: one(UserTable, {
		fields: [BillingTable.founderId],
		references: [UserTable.id],
	}),
	return: one(ReturnsTable, {
		fields: [BillingTable.id],
		references: [ReturnsTable.billingId],
	}),
}));
