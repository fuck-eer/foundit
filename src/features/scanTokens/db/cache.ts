import { getGlobalTag, getIdTag } from "@/lib/dataCache";
import { revalidateTag } from "next/cache";

export const getTokenGlobalTag = () => getGlobalTag("tokens");

export const getTokenIdTag = (id: string) => getIdTag("tokens", id);

export const revalidateTokenCache = (id: string) => {
	revalidateTag(getTokenGlobalTag());
	revalidateTag(getTokenIdTag(id));
};
