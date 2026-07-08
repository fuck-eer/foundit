import { getGlobalTag } from "@/lib/dataCache";
import { revalidateTag } from "next/cache";

export const getMessageGlobalTag = () => getGlobalTag("messages");

export const getMessageChatSessionTag = (chatSessionId: string) =>
	`chatSession:${chatSessionId}-messages` as const;

export const revalidateMessageCache = (chatSessionId: string) => {
	revalidateTag(getMessageGlobalTag());
	revalidateTag(getMessageChatSessionTag(chatSessionId));
};
