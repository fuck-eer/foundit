import { createEnv } from "@t3-oss/env-nextjs";
import z from "zod";

export const env = createEnv({
	server: {
		SUPABASE_DB_URL: z.string().min(1),
		CLERK_SECRET_KEY: z.string().min(1),
		CLERK_WEBHOOK_SECRET: z.string().min(1),
		// Shiprocket API credentials (optional for migrations, required for runtime)
		SHIPROCKET_API_EMAIL: z
			.string()
			.min(1)
			.optional()
			.describe("Shiprocket external user email"),
		SHIPROCKET_API_PASSWORD: z
			.string()
			.min(1)
			.optional()
			.describe("Shiprocket external user password"),
		// Shiprocket webhook verification (optional)
		SHIPROCKET_WEBHOOK_SECRET: z
			.string()
			.optional()
			.describe("Shiprocket webhook secret for signature verification"),
	},
	experimental__runtimeEnv: process.env,
});
