import {
	getFounderTag,
	getGlobalTag,
	getIdTag,
	getOwnerTag,
} from "@/lib/dataCache";
import { revalidateTag } from "next/cache";

export const getBillingGlobalTag = () => getGlobalTag("billings");

export const getBillingIdTag = (id: string) => getIdTag("billings", id);

export const getBillingUserOwnerTag = (userId: string) =>
	getOwnerTag("billings", userId);
export const getBillingUserFounderTag = (userId: string) =>
	getFounderTag("billings", userId);

export const revalidateBillingCache = (
	id: string,
	ownerId: string,
	founderId: string,
) => {
	revalidateTag(getBillingGlobalTag());
	revalidateTag(getBillingIdTag(id));
	revalidateTag(getBillingUserOwnerTag(ownerId));
	revalidateTag(getBillingUserFounderTag(founderId));
};
