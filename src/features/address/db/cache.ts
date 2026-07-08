import { getGlobalTag, getIdTag, getUserTag } from "@/lib/dataCache";
import { revalidateTag } from "next/cache";

export const getAddressGlobalTag = () => getGlobalTag("addresses");

export const getAddressByUserTag = (userId: string) =>
	getUserTag("addresses", userId);

export const getAddressIdTag = (id: string) => getIdTag("addresses", id);

export const revalidateAddressCache = (id: string, userId: string) => {
	revalidateTag(getAddressGlobalTag());
	revalidateTag(getAddressIdTag(id));
	revalidateTag(getAddressByUserTag(userId));
};
