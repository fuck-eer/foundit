import { pgEnum, pgTable, uuid, timestamp } from "drizzle-orm/pg-core";
import { createdAt, id, updatedAt } from "../schemaHelper";
import { UserTable } from "./Users";
import { TokenTable } from "./Tokens";
import { relations } from "drizzle-orm";
import { MessageTable } from "./Messages";

export const ChatSessionStatus = ["initiated", "started", "completed"] as const;
export type ChatSessionStatus = (typeof ChatSessionStatus)[number];
export const chatSessionStatusEnum = pgEnum(
	"ChatSessionStatusEnum",
	ChatSessionStatus
);

export const ChatSessionTable = pgTable("chatSessions", {
	id,
	createdAt,
	updatedAt,
	ownerId: uuid().references(() => UserTable.id, {
		onDelete: "cascade",
	}),
	founderId: uuid().references(() => UserTable.id, {
		onDelete: "cascade",
	}),
	tokenId: uuid().references(() => TokenTable.id, {
		onDelete: "cascade",
	}),
	status: chatSessionStatusEnum().default("initiated").notNull(),
	startedAt: timestamp({ withTimezone: true }),
	completedAt: timestamp({ withTimezone: true }),
});

export const ChatSessionRelations = relations(
	ChatSessionTable,
	({ one, many }) => ({
		owner: one(UserTable, {
			relationName: "owner",
			fields: [ChatSessionTable.ownerId],
			references: [UserTable.id],
		}),
		founder: one(UserTable, {
			relationName: "founder",
			fields: [ChatSessionTable.founderId],
			references: [UserTable.id],
		}),
		token: one(TokenTable, {
			fields: [ChatSessionTable.tokenId],
			references: [TokenTable.id],
		}),
		messages: many(MessageTable),
	})
);
