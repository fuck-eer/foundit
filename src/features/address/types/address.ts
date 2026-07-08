import { AddressTable } from "@/drizzle/schema";

// Inferred types from Drizzle schema
export type Address = typeof AddressTable.$inferSelect;
export type AddressInsert = typeof AddressTable.$inferInsert;

// Parsed address from Google Maps reverse geocoding
export interface ParsedAddress {
	addressLine1: string;
	addressLine2?: string;
	city: string;
	state: string;
	postalCode: string;
	country: string;
	formattedAddress: string;
	placeId?: string;
}

// Address with coordinates
export interface AddressWithCoordinates extends ParsedAddress {
	latitude: number;
	longitude: number;
}

// Modal modes
export type AddressModalMode = "add" | "edit";

// Default label options
export const ADDRESS_LABEL_PRESETS = ["Home", "Work", "Other"] as const;
export type AddressLabelPreset = (typeof ADDRESS_LABEL_PRESETS)[number];

// Max addresses per user
export const MAX_ADDRESSES_PER_USER = 10;

// Default map center (India - can be changed based on user's location)
export const DEFAULT_MAP_CENTER = {
	lat: 20.5937,
	lng: 78.9629,
};

export const DEFAULT_MAP_ZOOM = 15;
