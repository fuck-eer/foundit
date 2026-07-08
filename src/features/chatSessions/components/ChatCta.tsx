import { cn } from "@/lib/utils";
import React from "react";
import {
	getOptionsForRole,
	isAddressStep,
	getAddressSelectingRole,
	isChatTerminated,
	type TargetRole,
} from "../config/flowTemplates";
import type { ChatStep } from "@/drizzle/schema/ChatSessions";
import { ChatOptions } from "./ChatOptions";
import { AddressSelector } from "./AddressSelector";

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

interface ChatCtaProps {
	className?: string;
	chatSessionId: string;
	currentStep: ChatStep;
	userRole: TargetRole;
	userAddresses?: Address[];
}

const ChatCta = ({
	className,
	chatSessionId,
	currentStep,
	userRole,
	userAddresses = [],
}: ChatCtaProps) => {
	// Check if chat is in a terminal state
	if (isChatTerminated(currentStep)) {
		return (
			<div
				className={cn(
					"flex flex-col items-center justify-center py-4 px-6 backdrop-blur-[100px] gap-2 rounded-md",
					className
				)}
			>
				<p className='text-sm text-muted-foreground'>
					This conversation has ended.
				</p>
			</div>
		);
	}

	// Special handling for confirming_delivery step (Shiprocket order in progress)
	if (currentStep === "confirming_delivery") {
		return (
			<div
				className={cn(
					"flex flex-col items-center justify-center py-4 px-6 backdrop-blur-[100px] gap-3 rounded-md",
					className
				)}
			>
				<div className='flex items-center gap-2'>
					<div className='animate-spin rounded-full h-4 w-4 border-b-2 border-primary'></div>
					<p className='text-sm text-muted-foreground'>
						Setting up delivery with our courier partner...
					</p>
				</div>
			</div>
		);
	}

	// Check if this is an address selection step
	if (isAddressStep(currentStep)) {
		const addressSelectingRole = getAddressSelectingRole(currentStep);

		// If it's this user's turn to select an address
		if (addressSelectingRole === userRole) {
			return (
				<div
					className={cn(
						"flex flex-col items-center justify-center py-4 px-6 gap-4 rounded-md backdrop-blur-3xl bg-background/80",
						className
					)}
				>
					<AddressSelector
						chatSessionId={chatSessionId}
						addresses={userAddresses}
					/>
					<p className='text-xs text-muted-foreground'>
						Select an address for the pickup/delivery
					</p>
				</div>
			);
		}

		// Not this user's turn for address selection
		return (
			<div
				className={cn(
					"flex flex-col items-center justify-center py-4 px-6 backdrop-blur-[100px] gap-2 rounded-md",
					className
				)}
			>
				<p className='text-sm text-muted-foreground'>
					Waiting for the other party to select their address...
				</p>
			</div>
		);
	}

	// Get options for this user's role
	const options = getOptionsForRole(currentStep, userRole);

	// No options available for this user at current step
	if (options.length === 0) {
		return (
			<div
				className={cn(
					"flex flex-col items-center justify-center py-4 px-6 backdrop-blur-[100px] gap-2 rounded-md",
					className
				)}
			>
				<p className='text-sm text-muted-foreground'>
					We don&apos;t allow direct chat between owner and finder to ensure
					your privacy. Please select an option from above for reply.
				</p>
			</div>
		);
	}

	// Show options for this user
	return (
		<div
			className={cn(
				"flex flex-col items-center justify-center py-4 px-6 backdrop-blur-[100px] gap-4 rounded-md bg-gray-800/60",
				className
			)}
		>
			<ChatOptions
				chatSessionId={chatSessionId}
				currentStep={currentStep}
				userRole={userRole}
			/>
			<p className='text-xs text-muted-foreground'>
				We don&apos;t allow direct chat between owner and finder to ensure your
				privacy. Please select an option from above for reply.
			</p>
		</div>
	);
};

export default ChatCta;
