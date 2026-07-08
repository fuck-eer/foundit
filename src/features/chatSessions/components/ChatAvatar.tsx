"use client";
import Image from "next/image";
import { redirect } from "next/navigation";
import React from "react";
import { ChatSchema } from "../schemas/chatSession";
import { cn } from "@/lib/utils";

type Props = {
	isOwnedChat?: boolean;
	session: ChatSchema;
};

const ChatAvatar = ({ session, isOwnedChat = false }: Props) => {
	// For owned chats, show the founder's avatar (the person who found the item)
	// For found chats, show the owner's avatar (the person who owns the item)
	const user = isOwnedChat ? session.founder : session.owner;
	const imageUrl = user?.imageUrl;
	const username = user?.username || "User";

	return (
		<div
			key={session.id}
			onClick={() => {
				redirect(`/chats/${session.id}`);
			}}
			className={cn(
				"w-7 h-7 rounded-full flex justify-center items-center",
				isOwnedChat ? "avatarShadowOwnedChat" : "avatarShadowFoundChat"
			)}
		>
			{imageUrl ? (
				<Image
					width={28}
					height={28}
					src={imageUrl}
					alt={username}
					className='w-full h-full rounded-full object-cover'
				/>
			) : (
				<div className='w-full h-full rounded-full bg-muted flex items-center justify-center text-xs font-medium text-muted-foreground'>
					{username.charAt(0).toUpperCase()}
				</div>
			)}
		</div>
	);
};

export default ChatAvatar;
