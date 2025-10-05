import { db } from "@/drizzle/db";
import { UserTable } from "@/drizzle/schema";
import { getUserIdTag } from "@/features/users/db/cache";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { cacheTag } from "next/dist/server/use-cache/cache-tag";

const client = await clerkClient();

export const getCurrentUser = async (options?: { allData?: boolean }) => {
	const { userId, sessionClaims, redirectToSignIn } = await auth();
	return {
		clerkUserId: userId,
		userId: sessionClaims?.dbId,
		user:
			options?.allData && sessionClaims?.dbId != null
				? await getUser(sessionClaims?.dbId)
				: undefined,
		redirectToSignIn,
	};
};

export const syncClerkUserMetadata = async (user: {
	clerkUserId: string;
	id: string;
}) => {
	return client.users.updateUserMetadata(user.clerkUserId, {
		publicMetadata: {
			dbId: user.id,
		},
	});
};

const getUser = async (id: string) => {
	"use cache";
	cacheTag(getUserIdTag(id));

	return (
		db.query.UserTable.findFirst({
			where: eq(UserTable.id, id),
		}) ?? null
	);
};
