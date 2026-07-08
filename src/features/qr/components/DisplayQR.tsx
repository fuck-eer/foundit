"use client";
import useQRCode from "@/hooks/useQrCode";
import React, { useEffect, useRef } from "react";

const qrStringCreator = (code: string) => {
	return `https://vlrlh69k-3000.inc1.devtunnels.ms/found/qr/${code}`;
};

const DisplayQR = ({
	QRstring,
	size = 300,
	margin = 0,
}: {
	QRstring: string;
	size?: number;
	margin?: number;
}) => {
	const { qrCode } = useQRCode(qrStringCreator(QRstring), size, margin ?? 0);
	const ref = useRef<HTMLDivElement>(null);
	useEffect(() => {
		if (ref.current && qrCode) {
			qrCode.append(ref.current);
		}
	}, [qrCode]);
	return (
		<div className='flex items-center justify-center'>
			<div ref={ref} />
		</div>
	);
};

export default DisplayQR;
