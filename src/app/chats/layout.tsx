import PageLayout from "@/components/atoms/PageLayout";
import { db } from "@/drizzle/db";
import { ChatSessionTable } from "@/drizzle/schema/ChatSessions";
import LeftNav from "@/features/chatSessions/components/LeftNav";
import {
	getChatSessionUserFounderTag,
	getChatSessionUserOwnerTag,
} from "@/features/chatSessions/db/cache";
import { getCurrentUser } from "@/services/clerk";
import { eq, or } from "drizzle-orm";
import { cacheTag } from "next/dist/server/use-cache/cache-tag";

const layout = async ({ children }: { children: React.ReactNode }) => {
	const { userId, redirectToSignIn } = await getCurrentUser();
	if (userId == null) return redirectToSignIn();
	const chatSessions = await getChatSessions(userId);
	const showLeftNav =
		chatSessions.ownedChatSessions.length > 0 ||
		chatSessions.foundChatSessions.length > 0;
	const showDivider =
		chatSessions.ownedChatSessions.length > 0 &&
		chatSessions.foundChatSessions.length > 0;

	return (
		<PageLayout className='min-w-[90%] lg:min-w-[80%] 2xl:min-w-[86rem] max-w-[86rem] flex-row gap-4 items-stretch justify-start'>
			<LeftNav
				chatSessions={chatSessions}
				showLeftNav={showLeftNav}
				showDivider={showDivider}
			/>
			<section className='grow flex justify-center items-center'>
				{children}
			</section>
		</PageLayout>
	);
};

export default layout;

export const getChatSessions = async (userId: string) => {
	"use cache";
	cacheTag(getChatSessionUserOwnerTag(userId));
	cacheTag(getChatSessionUserFounderTag(userId));

	const foundChatSessions = await db.query.ChatSessionTable.findMany({
		where: or(eq(ChatSessionTable.founderId, userId)),
		columns: {
			id: true,
			ownerId: true,
			founderId: true,
			tokenId: true,
			createdAt: true,
			updatedAt: true,
			status: true,
		},
		with: {
			owner: {
				columns: {
					id: true,
					username: true,
					imageUrl: true,
				},
			},
		},
	});
	const ownedChatSessions = await db.query.ChatSessionTable.findMany({
		where: or(eq(ChatSessionTable.ownerId, userId)),
		columns: {
			id: true,
			ownerId: true,
			founderId: true,
			tokenId: true,
			createdAt: true,
			updatedAt: true,
			status: true,
		},
		with: {
			founder: {
				columns: {
					id: true,
					username: true,
					imageUrl: true,
				},
			},
		},
	});

	// Placeholder for fetching chat sessions
	return {
		foundChatSessions: foundChatSessions ?? [],
		ownedChatSessions: ownedChatSessions ?? [],
	};
};
