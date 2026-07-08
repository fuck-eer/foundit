import { pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { createdAt, id, updatedAt } from "../schemaHelper";

/**
 * ShiprocketTokens Table
 * Stores Shiprocket API tokens with expiration tracking for automatic refresh.
 * This is effectively a single-row table (only one active token at a time).
 */
export const ShiprocketTokensTable = pgTable("shiprocket_tokens", {
	id,
	token: text().notNull(),
	companyId: text().notNull(), // From Shiprocket response
	expiresAt: timestamp({ withTimezone: true }).notNull(),
	createdAt,
	updatedAt,
});
