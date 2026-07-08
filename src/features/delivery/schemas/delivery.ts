import { z } from "zod";

export const ServiceabilityCheckSchema = z.object({
	chatSessionId: z.string().uuid("Invalid chat session ID"),
});

export type ServiceabilityCheckInput = z.infer<typeof ServiceabilityCheckSchema>;

export const ConfirmDeliverySchema = z.object({
	chatSessionId: z.string().uuid("Invalid chat session ID"),
	selectedCourier: z.string().optional(),
	paymentMethod: z.enum(["COD", "Prepaid"]).default("COD"),
});

export type ConfirmDeliveryInput = z.infer<typeof ConfirmDeliverySchema>;
