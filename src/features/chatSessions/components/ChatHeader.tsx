"use client";
import React from "react";
import { UserInfoType } from "./ChatPanel";
import Image from "next/image";
import { cn } from "@/lib/utils";

const ChatHeader = ({
	userInfo,
	className,
}: {
	userInfo: UserInfoType;
	className?: string;
}) => {
	return (
		<div
			className={cn(
				"flex flex-row items-center gap-4 border border-muted p-4 px-6 rounded-md bg-dark-gray/80 backdrop-blur-3xl min-h-[4.625rem]",
				className
			)}
			style={{
				backdropFilter: "blur(40px)",
			}}
		>
			<div className='flex flex-row items-center gap-5 grow'>
				<div
					className={cn(
						"rounded-full flex justify-center items-center",
						userInfo.userIs !== "owner"
							? "avatarShadowOwnedChat"
							: "avatarShadowFoundChat"
					)}
				>
					<Image
						src={userInfo.imageUrl || "/default-avatar.png"}
						alt={userInfo.username || "User avatar"}
						width={36}
						height={36}
						className='w-full h-full rounded-full object-cover'
					/>
				</div>
				<div className='flex flex-col gap-1 grow'>
					<h6 className='capitalize'>{userInfo.username}</h6>
					<div className='flex gap-2 text-sm text-muted-foreground font-medium'>
						<p>
							<span className='font-semibold text-foreground'>#1</span> Found
						</p>
						<p>⭐ 3.5</p>
					</div>
				</div>
			</div>
		</div>
	);
};

export default ChatHeader;
