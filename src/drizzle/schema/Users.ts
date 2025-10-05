import { pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { createdAt, id, updatedAt } from "../schemaHelper";
import { relations } from "drizzle-orm";
import { QRCodeTable } from "./QRcodes";
import { AddressTable } from "./Addresses";
import { ChatSessionTable } from "./ChatSessions";
import { MessageTable } from "./Messages";

export const UserTable = pgTable("users", {
	id,
	username: text().notNull(),
	clerkUserId: text().notNull().unique(),
	imageUrl: text(),
	email: text().notNull(),
	phoneNo: text(),
	deletedAt: timestamp({ withTimezone: true }),
	createdAt,
	updatedAt,
});

export const UserRelations = relations(UserTable, ({ many }) => ({
	qrcodes: many(QRCodeTable),
	addresses: many(AddressTable),
	ownedChatSessions: many(ChatSessionTable, {
		relationName: "owner",
	}),
	founderChatSessions: many(ChatSessionTable, {
		relationName: "founder",
	}),
	messages: many(MessageTable),
}));
