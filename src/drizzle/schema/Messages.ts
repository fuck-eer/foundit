import { boolean, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { createdAt, id, updatedAt } from "../schemaHelper";
import { ChatSessionTable } from "./ChatSessions";
import { UserTable } from "./Users";
import { relations } from "drizzle-orm/relations";

export const MessageTable = pgTable("messages", {
	id,
	createdAt,
	updatedAt,
	chatSessionId: uuid().references(() => ChatSessionTable.id, {
		onDelete: "cascade",
	}),
	senderId: uuid().references(() => UserTable.id, {
		onDelete: "cascade",
	}),
	messageText: text().notNull(),
	isRead: boolean().default(false).notNull(),
});

export const MessageRelations = relations(MessageTable, ({ one }) => ({
	chatSession: one(ChatSessionTable, {
		fields: [MessageTable.chatSessionId],
		references: [ChatSessionTable.id],
	}),
	sender: one(UserTable, {
		fields: [MessageTable.senderId],
		references: [UserTable.id],
	}),
}));
