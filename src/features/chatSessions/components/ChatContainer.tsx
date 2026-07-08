import { cn } from "@/lib/utils";
import React from "react";
import { MessageType } from "./ChatPanel";
import ChatMessage from "./ChatMessage";
import { getCurrentUser } from "@/services/clerk";

const ChatContainer = async ({
	className,
	messages,
}: {
	className?: string;
	messages: MessageType[];
}) => {
	const { userId } = await getCurrentUser();
	return (
		<div
			className={cn(
				"w-full h-full flex flex-col justify-end gap-3 overflow-y-auto no-scrollbar py-20",
				className
			)}
		>
			{messages.map((msg) => (
				<ChatMessage
					key={msg.id}
					createdAt={msg.createdAt}
					messageText={msg.messageText}
					toRight={msg.senderId === userId}
					messageType={msg.messageType}
					actionType={msg.actionType}
				/>
			))}
		</div>
	);
};

export default ChatContainer;
