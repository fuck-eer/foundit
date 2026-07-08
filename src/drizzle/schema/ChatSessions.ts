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

// Chat step enum for state machine
export const ChatSteps = [
	"awaiting_owner_response",
	"owner_rejected",
	"awaiting_founder_address",
	"awaiting_owner_address",
	"initiate_delivery",
	"confirming_delivery", // New step: Shiprocket serviceability check & order creation in progress
	"return_initiated",
	"return_completed",
	"return_cancelled",
] as const;
export type ChatStep = (typeof ChatSteps)[number];
export const chatStepEnum = pgEnum("chat_step", ChatSteps);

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
	currentStep: chatStepEnum().default("awaiting_owner_response").notNull(),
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
