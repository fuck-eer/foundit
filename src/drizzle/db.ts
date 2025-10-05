import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "./schema";
import { Client } from "pg";
import { env } from "@/data/env/server";

const client = new Client({
	connectionString: env.SUPABASE_DB_URL!,
});
client.connect();
export const db = drizzle({
	schema,
	client,
});
