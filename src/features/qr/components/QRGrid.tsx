"use client";
import React from "react";
import QRCard, { AddQRCard } from "./QRCard";

const QRGrid = ({
	qrCodes,
}: {
	qrCodes: {
		id: string;
		qrCode: string;
		qrName: string;
		isActive: boolean | null;
	}[];
}) => {
	return (
		<>
			<AddQRCard />
			{qrCodes.map((qr) => (
				<QRCard
					key={qr.id}
					id={qr.id}
					qrString={qr.qrCode}
					qrName={qr.qrName}
					isActive={qr.isActive ?? false}
				/>
			))}
		</>
	);
};

export default QRGrid;
