import { z } from "zod";

export const QrSchema = z.object({
	qrName: z.string().min(1).max(20),
	isActive: z.boolean().nullable(),
});
