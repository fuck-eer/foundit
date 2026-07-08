import { cn } from "@/lib/utils";
import React from "react";
import ChatHeader from "./ChatHeader";
import ChatCta from "./ChatCta";
import ChatContainer from "./ChatContainer";
import type { ChatStep } from "@/drizzle/schema/ChatSessions";
import type { MessageType as DBMessageType } from "@/drizzle/schema/Messages";
import type { TargetRole } from "../config/flowTemplates";

export type UserInfoType = {
	id: string;
	username: string | null;
	imageUrl: string | null;
	userIs?: "owner" | "founder";
};

export type MessageType = {
	id: string;
	senderId: string | null;
	messageText: string;
	createdAt: Date;
	messageType: DBMessageType;
	actionType: string | null;
};

interface Address {
	id: string;
	label: string | null;
	addressLine1: string;
	addressLine2: string | null;
	city: string;
	state: string;
	postalCode: string;
	country: string;
	isDefault: boolean | null;
}

interface ChatPanelProps {
	messages: MessageType[];
	status: string;
	id: string;
	recipientUser: UserInfoType;
	currentStep: ChatStep;
	userRole: TargetRole;
	userAddresses?: Address[];
	unsafe_className?: {
		section?: string;
		header?: string;
		content?: string;
	};
}

const ChatPanel = ({
	messages,
	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	status,
	id,
	recipientUser,
	currentStep,
	userRole,
	userAddresses = [],
	unsafe_className,
}: ChatPanelProps) => {
	return (
		<section
			className={cn(
				"relative grow p-6 rounded-lg gradientBorder sectionBorder border border-muted/30 backdrop-blur-md shadow-xl flex flex-col justify-center gap-6",
				unsafe_className?.section
			)}
		>
			<ChatHeader
				userInfo={recipientUser}
				className='absolute left-6 top-6 right-6 z-10'
			/>
			<ChatContainer messages={messages} />

			<ChatCta
				className='absolute left-6 bottom-3 right-6 z-10'
				chatSessionId={id}
				currentStep={currentStep}
				userRole={userRole}
				userAddresses={userAddresses}
			/>
		</section>
	);
};

export default ChatPanel;
