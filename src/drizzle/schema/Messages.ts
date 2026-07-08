import {
	boolean,
	jsonb,
	pgEnum,
	pgTable,
	text,
	uuid,
} from "drizzle-orm/pg-core";
import { createdAt, id, updatedAt } from "../schemaHelper";
import { ChatSessionTable } from "./ChatSessions";
import { UserTable } from "./Users";
import { relations } from "drizzle-orm/relations";

// Message type enum
export const MessageTypes = ["system", "user_action"] as const;
export type MessageType = (typeof MessageTypes)[number];
export const messageTypeEnum = pgEnum("message_type", MessageTypes);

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
	// New fields for option-based chat flow
	messageType: messageTypeEnum().default("system").notNull(),
	actionType: text(), // e.g., "accept_chat", "select_address", "reject_item"
	actionPayload: jsonb(), // { addressId: "uuid" } or other contextual data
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
