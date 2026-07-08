import { db } from "@/drizzle/db";
import { ChatSessionTable } from "@/drizzle/schema/ChatSessions";
import { AddressTable } from "@/drizzle/schema/Addresses";
import ChatPanel from "@/features/chatSessions/components/ChatPanel";
import { getCurrentUser } from "@/services/clerk";
import { and, eq, or } from "drizzle-orm";
import React from "react";
import { isAddressStep } from "@/features/chatSessions/config/flowTemplates";
import type { TargetRole } from "@/features/chatSessions/config/flowTemplates";
import { ReturnsTable } from "@/drizzle/schema/Returns";
import OrderDetails from "@/features/chatSessions/components/OrderDetails";
import { cacheTag } from "next/dist/server/use-cache/cache-tag";
import { getChatSessionIdTag } from "@/features/chatSessions/db/cache";
import { getAddressByUserTag } from "@/features/address/db/cache";
import { getReturnChatSessionTag } from "@/features/returns/db/cache";

const page = async ({ params }: { params: Promise<{ chatId: string }> }) => {
	const { chatId } = await params;
	const { userIs, ...chatDetails } = await getChatSession(chatId);

	// Determine user role
	const currentStep = chatDetails.currentStep ?? "awaiting_owner_response";

	// Fetch user addresses only if needed for current step
	let userAddresses: Awaited<ReturnType<typeof getUserAddresses>> = [];
	if (isAddressStep(currentStep)) {
		const userId =
			userIs === "owner" ? chatDetails.ownerId : chatDetails.founderId;
		if (userId) {
			userAddresses = await getUserAddresses(userId);
		}
	}

	const orderDetails = await getOrderDetails(chatId);

	const billingDetails = orderDetails?.billing ?? null;

	return (
		<div className='flex h-full grow justify-between gap-4'>
			<ChatPanel
				messages={chatDetails.messages ?? []}
				recipientUser={
					userIs === "owner"
						? { ...chatDetails.founder!, userIs: "founder" }
						: { ...chatDetails.owner!, userIs: "owner" }
				}
				status={chatDetails.status ?? ""}
				id={chatId}
				currentStep={currentStep}
				userRole={userIs as TargetRole}
				userAddresses={userAddresses}
			/>
			{/* Chat specific Panel */}
			<div className='h-full w-[18.75rem] flex flex-col gap-4'>
				{/* Job details [owner,founder] */}
				<OrderDetails orderDetails={orderDetails} />
				{/* Payable Amount [owner,founder] */}
				{/* CTA to request delivery [owner,founder] */}
			</div>
		</div>
	);
};

export default page;

export const getChatSession = async (chatId: string) => {
	"use cache";
	cacheTag(getChatSessionIdTag(chatId));
	const { userId, redirectToSignIn } = await getCurrentUser();
	if (userId == null) return redirectToSignIn();
	const chatSession = await db.query.ChatSessionTable.findFirst({
		where: and(
			eq(ChatSessionTable.id, chatId),
			or(
				eq(ChatSessionTable.ownerId, userId),
				eq(ChatSessionTable.founderId, userId),
			),
		),
		columns: {
			id: true,
			ownerId: true,
			founderId: true,
			tokenId: true,
			createdAt: true,
			updatedAt: true,
			status: true,
			currentStep: true,
		},
		with: {
			owner: {
				columns: {
					id: true,
					username: true,
					imageUrl: true,
				},
			},
			founder: {
				columns: {
					id: true,
					username: true,
					imageUrl: true,
				},
			},
			token: true,
			messages: {
				columns: {
					id: true,
					senderId: true,
					messageText: true,
					createdAt: true,
					messageType: true,
					actionType: true,
				},
				orderBy: (messages, { asc }) => [asc(messages.createdAt)],
				limit: 50,
			},
		},
	});

	// Placeholder for fetching chat sessions
	return {
		userIs: userId === chatSession?.ownerId ? "owner" : "founder",
		...chatSession,
	};
};

const getUserAddresses = async (userId: string) => {
	"use cache";
	cacheTag(getAddressByUserTag(userId));
	const addresses = await db.query.AddressTable.findMany({
		where: eq(AddressTable.userId, userId),
		orderBy: (addresses, { desc }) => [desc(addresses.isDefault)],
	});
	return addresses;
};

export const getOrderDetails = async (chatId: string) => {
	"use cache";
	cacheTag(getReturnChatSessionTag(chatId));
	const { userId, redirectToSignIn } = await getCurrentUser();
	if (userId == null) return redirectToSignIn();
	const orderDetails = await db.query.ReturnsTable.findFirst({
		where: and(
			eq(ReturnsTable.chatSessionId, chatId),
			or(eq(ReturnsTable.ownerId, userId), eq(ReturnsTable.founderId, userId)),
		),
		columns: {
			id: true,
			chatSessionId: true,
			pickupAddressId: true,
			dropAddressId: true,
			billingId: true,
			updatedAt: true,
			returnStatus: true,
			ownerId: true,
			founderId: true,
		},
		with: {
			pickupAddress: {
				columns: {
					state: true,
					city: true,
					addressLine1: true,
					addressLine2: true,
					postalCode: true,
				},
			},
			dropAddress: {
				columns: {
					state: true,
					city: true,
					addressLine1: true,
					addressLine2: true,
					postalCode: true,
				},
			},
			billing: {
				columns: {
					deliveryCharge: true,
					platformFee: true,
					tax: true,
					rewardAmount: true,
					paymentMethod: true,
					paymentStatus: true,
					id: true,
				},
			},
		},
	});

	const userIsOwner = userId === orderDetails?.ownerId;

	return {
		userIs: userIsOwner ? "owner" : ("founder" as "founder" | "owner" | null),
		id: orderDetails?.id,
		address: userIsOwner
			? orderDetails?.dropAddress
			: orderDetails?.pickupAddress,
		returnStatus: orderDetails?.returnStatus,
		userId: userIsOwner ? orderDetails?.ownerId : orderDetails?.founderId,
		updatedAt: orderDetails?.updatedAt,
		billingId: orderDetails?.billingId,
		billing: orderDetails?.billing,
	};
};
