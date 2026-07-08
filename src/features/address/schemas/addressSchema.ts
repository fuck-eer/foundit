import { z } from "zod";

export const addressSchema = z.object({
	label: z.string().min(1, "Label is required").max(50, "Label is too long"),
	addressLine1: z
		.string()
		.min(1, "Address line 1 is required")
		.max(200, "Address is too long"),
	addressLine2: z
		.string()
		.max(200, "Address is too long")
		.optional()
		.nullable(),
	city: z.string().min(1, "City is required").max(100, "City name is too long"),
	state: z
		.string()
		.min(1, "State is required")
		.max(100, "State name is too long"),
	postalCode: z
		.string()
		.min(1, "Postal code is required")
		.max(20, "Postal code is too long"),
	country: z
		.string()
		.min(1, "Country is required")
		.max(100, "Country name is too long"),
	latitude: z.number().min(-90).max(90).optional().nullable(),
	longitude: z.number().min(-180).max(180).optional().nullable(),
	formattedAddress: z.string().max(500).optional().nullable(),
	placeId: z.string().max(500).optional().nullable(),
	isDefault: z.boolean().default(false),
});

export type AddressFormData = z.infer<typeof addressSchema>;

// Schema for updating an address (includes id)
export const updateAddressSchema = addressSchema.extend({
	id: z.string().uuid(),
});

export type UpdateAddressFormData = z.infer<typeof updateAddressSchema>;
