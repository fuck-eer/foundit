import { db } from "@/drizzle/db";
import { QRCodeTable } from "@/drizzle/schema";
import { getQrIdTag } from "@/features/qr/db/cache";
import {
	generateScanToken,
	getUserInfo,
} from "@/features/scanTokens/actions/scanActions";
import { eq } from "drizzle-orm";
import { cacheTag } from "next/dist/server/use-cache/cache-tag";
import { redirect } from "next/navigation";
import React from "react";
import { v4 as uuidv4 } from "uuid";

const Page = async ({ params }: { params: Promise<{ qrCode: string }> }) => {
	const { qrCode } = await params;
	//get qr details
	const qrDetails = await getQrDetails({ qrCode });
	if (!qrDetails) return <>Bad URL</>;

	const founderInfo = await getUserInfo();
	const tokenValue = uuidv4();
	const tokenDetails = await generateScanToken({
		qrCode: qrDetails.id,
		token: tokenValue,
		scannerDeviceInfo: JSON.stringify(founderInfo?.deviceInfo ?? {}),
		scannerIp: founderInfo?.ip ?? "IP not available",
	});

	if (tokenDetails.token) {
		return redirect(`/found/token/${tokenDetails.token}`);
	}

	return <div>Connecting you with the User...</div>;
};

const getQrDetails = async ({ qrCode }: { qrCode: string }) => {
	"use cache";
	cacheTag(getQrIdTag(qrCode));
	if (!qrCode) return null;
	try {
		const [qrDetails] = await db
			.select()
			.from(QRCodeTable)
			.where(eq(QRCodeTable.qrCode, qrCode));

		if (!qrDetails || !qrDetails.isActive) return null;
		return qrDetails;
	} catch (err) {
		console.log(err);
		return null;
	}
};

export default Page;
