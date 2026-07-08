"use server";
import { updateScanToken } from "./../db/scanToken";
import { TokenTable } from "@/drizzle/schema";
import { insertScanTokens } from "../db/scanToken";
import { headers } from "next/headers";
import z from "zod";

export const generateScanToken = async (
	data: typeof TokenTable.$inferInsert
) => {
	const tokenDetails = await insertScanTokens(data);
	return tokenDetails;
};

export const updateScanTokenUsage = async ({
	tokenId,
	data,
}: {
	tokenId: string;
	data: {
		isUsed?: boolean;
		chatCreated?: boolean;
	};
}) => {
	const updatedToken = await updateScanToken({
		id: tokenId,
		...data,
		updatedAt: new Date(),
	});
	return updatedToken;
};

function parseUserAgent(ua: string) {
	const deviceInfo = {
		browser: "Unknown",
		os: "Unknown",
		deviceType: "Desktop",
	};

	// Detect browser
	if (ua.includes("Chrome") && !ua.includes("Edg"))
		deviceInfo.browser = "Chrome";
	else if (ua.includes("Safari") && !ua.includes("Chrome"))
		deviceInfo.browser = "Safari";
	else if (ua.includes("Firefox")) deviceInfo.browser = "Firefox";
	else if (ua.includes("Edg")) deviceInfo.browser = "Edge";

	// Detect OS
	if (ua.includes("Windows")) deviceInfo.os = "Windows";
	else if (ua.includes("Mac OS")) deviceInfo.os = "macOS";
	else if (ua.includes("Linux")) deviceInfo.os = "Linux";
	else if (ua.includes("Android")) deviceInfo.os = "Android";
	else if (ua.includes("iOS") || ua.includes("iPhone") || ua.includes("iPad"))
		deviceInfo.os = "iOS";

	// Detect device type
	if (ua.includes("Mobile") || ua.includes("Android"))
		deviceInfo.deviceType = "Mobile";
	else if (ua.includes("Tablet") || ua.includes("iPad"))
		deviceInfo.deviceType = "Tablet";

	return deviceInfo;
}

export async function getUserInfo() {
	const headersList = await headers();

	const ip =
		headersList.get("x-forwarded-for")?.split(",")[0] ||
		headersList.get("x-real-ip") ||
		"IP not available";

	const userAgent = headersList.get("user-agent") || "Unknown";

	return {
		ip,
		userAgent,
		deviceInfo: parseUserAgent(userAgent),
		allHeaders: Object.fromEntries(headersList),
	};
}
