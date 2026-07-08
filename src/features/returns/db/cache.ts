import {
	getGlobalTag,
	getIdTag,
	getOwnerTag,
	getFounderTag,
} from "@/lib/dataCache";
import { revalidateTag } from "next/cache";

// Cache tag helpers for returns
export const getReturnGlobalTag = () => getGlobalTag("returns");
export const getReturnIdTag = (id: string) => getIdTag("returns", id);
export const getReturnOwnerTag = (ownerId: string) =>
	getOwnerTag("returns", ownerId);
export const getReturnFounderTag = (founderId: string) =>
	getFounderTag("returns", founderId);

// Custom tag for chat session relationship
export const getReturnChatSessionTag = (chatSessionId: string) =>
	`chatSession:${chatSessionId}-returns` as const;

/**
 * Revalidate all relevant return cache tags
 */
export const revalidateReturnCache = ({
	id,
	ownerId,
	founderId,
	chatSessionId,
}: {
	id: string;
	ownerId?: string | null;
	founderId?: string | null;
	chatSessionId?: string | null;
}) => {
	revalidateTag(getReturnGlobalTag());
	revalidateTag(getReturnIdTag(id));

	if (ownerId) {
		revalidateTag(getReturnOwnerTag(ownerId));
	}
	if (founderId) {
		revalidateTag(getReturnFounderTag(founderId));
	}
	if (chatSessionId) {
		revalidateTag(getReturnChatSessionTag(chatSessionId));
	}
};
