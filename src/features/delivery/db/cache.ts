import { getGlobalTag, getIdTag, getUserTag } from "@/lib/dataCache";
import { revalidateTag } from "next/cache";

export const getDeliveryGlobalTag = () => getGlobalTag("returns");
export const getDeliveryIdTag = (id: string) => getIdTag("returns", id);
export const getDeliveryUserTag = (userId: string) =>
	getUserTag("returns", userId);

export const revalidateDeliveryCache = (id: string, userId: string) => {
	revalidateTag(getDeliveryGlobalTag());
	revalidateTag(getDeliveryIdTag(id));
	revalidateTag(getDeliveryUserTag(userId));
};
