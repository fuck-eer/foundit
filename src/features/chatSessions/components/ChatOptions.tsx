"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { selectChatOption } from "../actions/selectOption";
import { getOptionsForRole, type TargetRole } from "../config/flowTemplates";
import type { ChatStep } from "@/drizzle/schema/ChatSessions";
import { DeliveryModal } from "@/features/delivery/components/DeliveryModal";

interface ChatOptionsProps {
	chatSessionId: string;
	currentStep: ChatStep;
	userRole: TargetRole;
}

const variantMap = {
	primary: "greenMuted",
	secondary: "secondary",
	danger: "destructive",
	outline: "outlineMuted",
} as const;

export function ChatOptions({
	chatSessionId,
	currentStep,
	userRole,
}: ChatOptionsProps) {
	const [isPending, startTransition] = useTransition();
	const [isDeliveryModalOpen, setIsDeliveryModalOpen] = useState(false);
	const router = useRouter();

	const options = getOptionsForRole(currentStep, userRole);

	const handleOptionClick = (optionKey: string) => {
		// Special handling for initiate_delivery - open the modal instead
		if (optionKey === "initiate_delivery") {
			setIsDeliveryModalOpen(true);
			return;
		}

		startTransition(async () => {
			const result = await selectChatOption(chatSessionId, optionKey);

			if (result.success) {
				router.refresh();
			} else {
				toast.error(result.error || "Failed to process your selection");
			}
		});
	};

	if (options.length === 0) {
		return null;
	}

	return (
		<>
			<div className='flex flex-wrap gap-3 justify-center'>
				{options.map((option) => (
					<Button
						key={option.key}
						variant={variantMap[option.variant]}
						onClick={() => handleOptionClick(option.key)}
						disabled={isPending}
						className='text-wrap h-auto py-2'
					>
						{isPending ? "Processing..." : option.label}
					</Button>
				))}
			</div>

			{/* Delivery Modal for Shiprocket integration */}
			<DeliveryModal
				chatSessionId={chatSessionId}
				isOpen={isDeliveryModalOpen}
				onOpenChange={setIsDeliveryModalOpen}
			/>
		</>
	);
}
