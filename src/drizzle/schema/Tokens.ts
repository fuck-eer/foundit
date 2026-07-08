import { boolean, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { createdAt, id, updatedAt } from "../schemaHelper";
import { QRCodeTable } from "./QRcodes";
import { relations } from "drizzle-orm";
import { ChatSessionTable } from "./ChatSessions";

export const TokenTable = pgTable("tokens", {
	id,
	qrCode: uuid().references(() => QRCodeTable.id, {
		onDelete: "cascade",
	}),
	//TODO: Have a founderId field as well here later
	token: text().notNull(),
	isUsed: boolean().default(false),
	chatCreated: boolean().default(false),
	scannerIp: text(),
	scannerDeviceInfo: text(),
	createdAt,
	updatedAt,
});

export const TokenRelations = relations(TokenTable, ({ one }) => ({
	qrcode: one(QRCodeTable, {
		fields: [TokenTable.qrCode],
		references: [QRCodeTable.id],
	}),
	chatSession: one(ChatSessionTable),
}));
