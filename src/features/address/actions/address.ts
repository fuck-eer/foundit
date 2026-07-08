"use server";

import { getCurrentUser } from "@/services/clerk";
import { addressSchema } from "../schemas/addressSchema";
import z from "zod";
import {
	addAddress as addAddressDb,
	updateAddress as updateAddressDb,
	deleteAddress as deleteAddressDb,
	setDefaultAddress as setDefaultAddressDb,
} from "../db/addresses";

export const addAddressAction = async (
	unsafeData: z.infer<typeof addressSchema>
) => {
	const data = addressSchema.parse(unsafeData);
	const userData = await getCurrentUser();
	if (userData.userId == null) {
		return userData.redirectToSignIn();
	}
	try {
		const newAddress = await addAddressDb({
			userId: userData.userId,
			label: data.label,
			addressLine1: data.addressLine1,
			addressLine2: data.addressLine2 || null,
			city: data.city,
			state: data.state,
			postalCode: data.postalCode,
			country: data.country,
			latitude: data.latitude,
			longitude: data.longitude,
			formattedAddress: data.formattedAddress || null,
			placeId: data.placeId || null,
			isDefault: data.isDefault,
			createdAt: new Date(),
			updatedAt: new Date(),
		});
		return { success: true, data: newAddress };
	} catch (e) {
		const errorMessage =
			e instanceof Error ? e.message : "Failed to add address";
		return { success: false, error: true, message: errorMessage };
	}
};

export const updateAddressAction = async (
	id: string,
	unsafeData: z.infer<typeof addressSchema>
) => {
	const data = addressSchema.parse(unsafeData);
	const userData = await getCurrentUser();
	if (userData.userId == null) {
		return userData.redirectToSignIn();
	}
	try {
		const updatedAddress = await updateAddressDb({
			id,
			userId: userData.userId,
			label: data.label,
			addressLine1: data.addressLine1,
			addressLine2: data.addressLine2 || null,
			city: data.city,
			state: data.state,
			postalCode: data.postalCode,
			country: data.country,
			latitude: data.latitude,
			longitude: data.longitude,
			formattedAddress: data.formattedAddress || null,
			placeId: data.placeId || null,
			isDefault: data.isDefault,
		});
		return { success: true, data: updatedAddress };
	} catch (e) {
		const errorMessage =
			e instanceof Error ? e.message : "Failed to update address";
		return { success: false, error: true, message: errorMessage };
	}
};

export const deleteAddressAction = async (id: string) => {
	const userData = await getCurrentUser();
	if (userData.userId == null) {
		return userData.redirectToSignIn();
	}
	try {
		const deletedAddress = await deleteAddressDb({
			id,
			userId: userData.userId,
		});
		return { success: true, data: deletedAddress };
	} catch (e) {
		const errorMessage =
			e instanceof Error ? e.message : "Failed to delete address";
		return { success: false, error: true, message: errorMessage };
	}
};

export const setDefaultAddressAction = async (id: string) => {
	const userData = await getCurrentUser();
	if (userData.userId == null) {
		return userData.redirectToSignIn();
	}
	try {
		const updatedAddress = await setDefaultAddressDb({
			id,
			userId: userData.userId,
		});
		return { success: true, data: updatedAddress };
	} catch (e) {
		const errorMessage =
			e instanceof Error ? e.message : "Failed to set default address";
		return { success: false, error: true, message: errorMessage };
	}
};
