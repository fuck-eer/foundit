import { ChatSessionStatus } from "@/drizzle/schema";

export type ChatSchema = {
	id: string;
	ownerId: string | null;
	founderId: string | null;
	tokenId: string | null;
	createdAt: Date;
	updatedAt: Date;
	status: ChatSessionStatus;
	owner?: {
		id: string;
		username: string;
		imageUrl: string | null;
	} | null;
	founder?: {
		id: string;
		username: string;
		imageUrl: string | null;
	} | null;
};

export type OrderDetailsType = {
	userIs: "owner" | "founder" | null;
	id: string | undefined;
	address:
		| {
				addressLine1: string;
				city: string;
				state: string;
				postalCode: string;
				addressLine2: string | null;
		  }
		| null
		| undefined;
	returnStatus:
		| "completed"
		| "pending"
		| "addresses_collected"
		| "delivery_initiated"
		| "in_transit"
		| "delivered"
		| "cancelled"
		| undefined;
	userId: string | undefined | null;
	updatedAt: Date | undefined;
	billingId: string | undefined | null;
};
