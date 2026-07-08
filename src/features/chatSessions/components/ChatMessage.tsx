import React from "react";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import { cn } from "@/lib/utils";
import type { MessageType } from "@/drizzle/schema/Messages";

dayjs.extend(relativeTime);

interface ChatMessageProps {
	messageText?: string;
	toRight?: boolean;
	createdAt?: Date;
	messageType?: MessageType;
	actionType?: string | null;
}

const ChatMessage = ({
	messageText,
	toRight = false,
	createdAt,
	messageType = "user_action",
	actionType,
}: ChatMessageProps) => {
	const formattedTime = createdAt ? dayjs(createdAt).fromNow() : null;

	// System messages are centered with muted styling
	if (messageType === "system") {
		return (
			<div className='flex justify-center mb-4'>
				<div className='max-w-[70%] rounded-lg bg-muted/50 px-4 py-3 flex flex-col gap-2 text-center'>
					{messageText && (
						<p className='text-sm text-muted-foreground'>{messageText}</p>
					)}
					{formattedTime && (
						<span className='text-xs opacity-50'>{formattedTime}</span>
					)}
				</div>
			</div>
		);
	}

	// User action messages show which option was selected
	return (
		<div className={`flex ${toRight ? "justify-end" : "justify-start"} mb-2`}>
			<div
				className={cn(
					"max-w-[40%] rounded-2xl text-primary-foreground px-4 py-4 flex flex-col gap-3",
					toRight
						? "bg-primary-muted rounded-tr-none"
						: "bg-muted rounded-tl-none"
				)}
			>
				{actionType && (
					<span className='text-xs px-2 py-0.5 bg-primary/10 rounded-full w-fit text-primary'>
						Action
					</span>
				)}
				{messageText && <p className='text-sm'>{messageText}</p>}
				{formattedTime && (
					<span className='text-xs opacity-70'>{formattedTime}</span>
				)}
			</div>
		</div>
	);
};

export default ChatMessage;
