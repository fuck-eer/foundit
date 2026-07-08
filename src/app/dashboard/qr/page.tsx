import SettingsPane from "@/components/molecules/SettingsPane";
import React from "react";
import QRGrid from "@/features/qr/components/QRGrid";
import { db } from "@/drizzle/db";
import { QRCodeTable } from "@/drizzle/schema";
import { and, desc, eq } from "drizzle-orm";
import { cacheTag } from "next/dist/server/use-cache/cache-tag";
import { getCurrentUser } from "@/services/clerk";
import { getQrUserTag } from "@/features/qr/db/cache";

const QrPage = async () => {
	const { userId, redirectToSignIn } = await getCurrentUser();
	if (userId == null) return redirectToSignIn();
	const qrCodes = await getQRCodes(userId);
	return (
		<SettingsPane
			header={"Manage QR Codes"}
			unsafe_className={{
				content:
					"grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4",
			}}
		>
			<QRGrid qrCodes={qrCodes} />
		</SettingsPane>
	);
};

export default QrPage;

export const getQRCodes = async (userId: string) => {
	"use cache";
	cacheTag(getQrUserTag(userId));
	const qrCodes = await db.query.QRCodeTable.findMany({
		where: and(eq(QRCodeTable.userId, userId)),
		orderBy: desc(QRCodeTable.createdAt),
		columns: {
			id: true,
			qrCode: true,
			qrName: true,
			createdAt: true,
			userId: true,
			isActive: true,
		},
	});
	return qrCodes;
};
