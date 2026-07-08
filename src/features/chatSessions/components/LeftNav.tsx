"use client";
import { cn } from "@/lib/utils";
import React from "react";
import ChatAvatar from "./ChatAvatar";
import { NotificationSwitch } from "@/components/ui/notificationSwitch";
import { ChatSchema } from "../schemas/chatSession";
import { useSelectedLayoutSegment } from "next/navigation";

type Props = {
	chatSessions: {
		ownedChatSessions: ChatSchema[];
		foundChatSessions: ChatSchema[];
	};
	showLeftNav: boolean;
	showDivider: boolean;
	showNotificationToggleInLeftNav?: boolean;
};

const LeftNav = ({ chatSessions, showLeftNav, showDivider }: Props) => {
	const segment = useSelectedLayoutSegment();
	const showNotificationToggle = segment !== null;
	return (
		<div
			className={cn(
				"flex gap-4 flex-col min-w-16 justify-between items-center bg-radial-[circle_at_50%_90%] from-muted/30 from-0% to-muted/20 to-100% gradientBorder leftNavBorder rounded-lg px-1 py-4",
				!showLeftNav && "hidden"
			)}
		>
			<div className='flex flex-col gap-6 grow'>
				{chatSessions.ownedChatSessions.length > 0 &&
					chatSessions.ownedChatSessions.map((session) => (
						<ChatAvatar key={session.id} session={session} isOwnedChat />
					))}
				{showDivider && (
					<div className='bg-muted-foreground/40 w-full h-[2px] rounded-full' />
				)}
				{chatSessions.foundChatSessions.length > 0 &&
					chatSessions.foundChatSessions.map((session) => (
						<ChatAvatar key={session.id} session={session} />
					))}
			</div>
			{showNotificationToggle && (
				<div className='-rotate-90'>
					<NotificationSwitch />
				</div>
			)}
		</div>
	);
};

export default LeftNav;
