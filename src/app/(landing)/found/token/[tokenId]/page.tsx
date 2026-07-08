import PageLayout from "@/components/atoms/PageLayout";
import { Button } from "@/components/ui/button";
import { db } from "@/drizzle/db";
import { TokenTable } from "@/drizzle/schema";
import { createNewChatSession } from "@/features/chatSessions/actions/chatSession";
import { getTokenIdTag } from "@/features/scanTokens/db/cache";
import { getCurrentUser } from "@/services/clerk";
import { eq } from "drizzle-orm";

import { cacheTag } from "next/dist/server/use-cache/cache-tag";
import React from "react";

const page = async ({ params }: { params: Promise<{ tokenId: string }> }) => {
	const { tokenId } = await params;

	const { userId, redirectToSignIn } = await getCurrentUser();
	if (!userId) await redirectToSignIn();

	console.log("userId ID from params:", userId);

	const tokenMetadata = await getTokenMetadata({ token: tokenId });
	if (!tokenMetadata) return <>Invalid or Expired Token</>;

	if (!tokenMetadata.qrcode || !tokenMetadata.qrcode.userId) {
		return <>Owner and QR information is missing for this token.</>;
	}

	return (
		<PageLayout className='items-center'>
			<div className='mainRadialGradient border-primary-muted/20 mt-20 backdrop-blur-lg border rounded-lg flex flex-col gap-4 p-6 min-h-[400px] max-w-[350px] relative'>
				<div className='bg-black h-4 rounded-full relative w-20 self-center mb-4'>
					<div className='absolute w-6 h-6 rounded-full bg-black top-0 left-[50%] translate-x-[-50%] translate-y-[-40%]' />
				</div>
				<div className='grow space-y-3'>
					<h1 className='text-2xl font-semibold'>
						🎉 Plot Twist: You&apos;re the Hero!
					</h1>
					<p className='text-muted-foreground'>
						This item belongs to{" "}
						<span className='font-medium text-foreground'>
							{tokenMetadata.qrcode?.user?.username}
						</span>
						, who is probably frantically searching their couch cushions right
						now.
					</p>
					<p className='text-sm text-muted-foreground'>
						Be the person your dog thinks you are — start a chat and make their
						day! 🐕
					</p>
				</div>
				<div className='flex gap-3'>
					{userId === tokenMetadata.qrcode?.userId ? (
						<Button className='w-full text-[12px]' variant={"ghost"}>
							Please don't chat with yourself! Go Back 🥲
						</Button>
					) : (
						<>
							<Button className='text-[12px]' variant={"ghost"}>
								Nope
							</Button>
							<form
								className='grow'
								action={
									userId === tokenMetadata.qrcode?.userId
										? undefined
										: createNewChatSession.bind(null, {
												tokenId: tokenMetadata.id,
												ownerId: tokenMetadata.qrcode.userId,
												userId: userId!,
										  })
								}
							>
								<Button
									type='submit'
									className='w-full text-[12px] cursor-pointer'
								>
									Reunite & Feel Awesome ✨
								</Button>
							</form>
						</>
					)}
				</div>
			</div>
		</PageLayout>
	);
};

export default page;

export const getTokenMetadata = async ({ token }: { token: string }) => {
	"use cache";
	cacheTag(getTokenIdTag(token));
	const tokenMetaData = await db.query.TokenTable.findFirst({
		where: eq(TokenTable.token, token),
		columns: {
			id: true,
			token: true,
			isUsed: true,
			chatCreated: true,
			scannerIp: true,
			scannerDeviceInfo: true,
			createdAt: true,
		},
		with: {
			qrcode: {
				columns: {
					id: true,
					qrCode: true,
					qrName: true,
					isActive: true,
					userId: true,
				},
				with: {
					user: {
						columns: {
							id: true,
							username: true,
						},
					},
				},
			},
		},
	});

	return tokenMetaData;
};
