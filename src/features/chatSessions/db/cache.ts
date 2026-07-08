import {
	getFounderTag,
	getGlobalTag,
	getIdTag,
	getOwnerTag,
} from "@/lib/dataCache";
import { revalidateTag } from "next/cache";

export const getChatSessionGlobalTag = () => getGlobalTag("chatSessions");

export const getChatSessionIdTag = (id: string) => getIdTag("chatSessions", id);

export const getChatSessionUserOwnerTag = (userId: string) =>
	getOwnerTag("chatSessions", userId);
export const getChatSessionUserFounderTag = (userId: string) =>
	getFounderTag("chatSessions", userId);

export const revalidateChatSessionCache = (id: string, userId: string) => {
	revalidateTag(getChatSessionGlobalTag());
	revalidateTag(getChatSessionIdTag(id));
	revalidateTag(getChatSessionUserOwnerTag(userId));
	revalidateTag(getChatSessionUserFounderTag(userId));
};
