import { getGlobalTag, getIdTag, getUserTag } from "@/lib/dataCache";
import { revalidateTag } from "next/cache";

export const getQrGlobalTag = () => getGlobalTag("qrs");

export const getQrIdTag = (id: string) => getIdTag("qrs", id);

export const getQrUserTag = (userId: string) => getUserTag("qrs", userId);

export const revalidateQrCache = (id: string, userId: string) => {
	revalidateTag(getQrGlobalTag());
	revalidateTag(getQrIdTag(id));
	revalidateTag(getQrUserTag(userId));
};
