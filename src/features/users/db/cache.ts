import { getGlobalTag, getIdTag } from "@/lib/dataCache";
import { revalidateTag } from "next/cache";

export const getUserGlobalTag = () => getGlobalTag("users");

export const getUserIdTag = (id: string) => getIdTag("users", id);

export const revalidateUserCache = (id: string) => {
	revalidateTag(getUserGlobalTag());
	revalidateTag(getUserIdTag(id));
};
