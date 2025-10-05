import { relations } from "drizzle-orm";
import { boolean, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { createdAt, id, updatedAt } from "../schemaHelper";
import { UserTable } from "./Users";
import { TokenTable } from "./Tokens";

export const QRCodeTable = pgTable("qrcodes", {
	id,
	userId: uuid().references(() => UserTable.id, {
		onDelete: "cascade",
	}),
	qrCode: text().notNull(),
	qrName: text().notNull(),
	isActive: boolean().default(true),
	createdAt,
	updatedAt,
});

export const QRCodeRelationShips = relations(QRCodeTable, ({ one, many }) => ({
	user: one(UserTable, {
		fields: [QRCodeTable.userId],
		references: [UserTable.id],
	}),
	token: many(TokenTable),
}));
