"use client";
import QRCodeStyling, {
	CornerDotType,
	CornerSquareType,
	ErrorCorrectionLevel,
	Mode,
	Options,
	TypeNumber,
} from "qr-code-styling";
import { useEffect, useState } from "react";

export const getOptions = (
	value: string,
	size: number,
	margin = 0 as number
): Options => ({
	type: "canvas",
	shape: "square",
	width: size,
	height: size,
	data: value,
	margin: margin ?? 0,
	qrOptions: {
		typeNumber: 0 as TypeNumber,
		mode: "Byte" as Mode,
		errorCorrectionLevel: "L" as ErrorCorrectionLevel,
	},
	imageOptions: {
		saveAsBlob: true,
		hideBackgroundDots: false,
		imageSize: 0,
		margin: 0,
	},
	dotsOptions: {
		type: "rounded",
		color: "#fe7d5b",
		roundSize: true,
	},
	backgroundOptions: { round: 0, color: "#ffffff00" },

	cornersSquareOptions: { type: "" as CornerSquareType, color: "#fe7d5b" },
	cornersDotOptions: { type: "" as CornerDotType, color: "#fe7d5b" },
});

const useQRCode = (value: string, size: number, margin?: number) => {
	const [qrCode, setQrCode] = useState<QRCodeStyling | null>(null);

	// Initialize QRCodeStyling only on the client side
	useEffect(() => {
		const qrInstance = new QRCodeStyling(getOptions(value, size, margin));
		setQrCode(qrInstance);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []); // Only run once on mount

	useEffect(() => {
		if (!qrCode) return;
		qrCode.update(getOptions(value, size, margin));
	}, [qrCode, size, margin, value]);

	return { qrCode };
};

export default useQRCode;
