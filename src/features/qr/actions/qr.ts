"use server";

import { getCurrentUser } from "@/services/clerk";
import { QrSchema } from "../schemas/qr";
import z from "zod";
import { deleteQr, insertQr, updateQr } from "../db/qr";

export const addQrCode = async (
	unsafeData: z.infer<typeof QrSchema>,
	qrCode: string
) => {
	const data = QrSchema.parse(unsafeData);
	const userData = await getCurrentUser();
	if (userData.userId == null) {
		return userData.redirectToSignIn();
	}
	try {
		const generatedQRCode = await insertQr({
			userId: userData.userId,
			qrCode: qrCode,
			qrName: data.qrName,
			isActive: data.isActive,
			createdAt: new Date(),
			updatedAt: new Date(),
		});
		return generatedQRCode;
	} catch (e) {
		return { error: true, message: "Failed to add QR Code", log: e };
	}
};

export const editQrCode = async (
	id: string,
	unsafeData: z.infer<typeof QrSchema>
) => {
	const data = QrSchema.parse(unsafeData);
	const userData = await getCurrentUser();
	if (userData.userId == null) {
		return userData.redirectToSignIn();
	}
	try {
		const updatedQRCode = await updateQr({
			id,
			qrName: data.qrName,
			isActive: data.isActive,
			updatedAt: new Date(),
			userId: userData.userId,
		});
		return updatedQRCode;
	} catch (e) {
		return { error: true, message: "Failed to edit QR Code", log: e };
	}
};

export const deleteQrCode = async (id: string) => {
	const userDate = await getCurrentUser();
	if (userDate.userId == null) {
		return userDate.redirectToSignIn();
	}
	try {
		const deletedQRCode = await deleteQr({ id, userId: userDate.userId });
		return deletedQRCode;
	} catch (e) {
		return { error: true, message: "Failed to delete QR Code", log: e };
	}
};
