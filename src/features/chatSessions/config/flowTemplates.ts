import type { ChatStep } from "@/drizzle/schema/ChatSessions";

export type OptionVariant = "primary" | "secondary" | "danger" | "outline";
export type TargetRole = "owner" | "founder";

export interface FlowOption {
	key: string;
	label: string;
	variant: OptionVariant;
	targetRole: TargetRole;
	nextStep: ChatStep;
	requiresPayload?: "address" | "none";
}

export interface StepConfig {
	systemMessage: string;
	options: FlowOption[];
	createReturnRecord?: boolean;
	isAddressStep?: boolean;
}

export const FLOW_CONFIG: Record<ChatStep, StepConfig> = {
	awaiting_owner_response: {
		systemMessage:
			"Hey there, I have found this item of yours and want to return it to you! Please accept this chat request to start the process.",
		options: [
			{
				key: "reject_item",
				label: "Thanks, I don't need it anymore",
				variant: "outline",
				targetRole: "owner",
				nextStep: "owner_rejected",
			},
			{
				key: "accept_chat",
				label: "Thanks, I am initiating a delivery request please accept",
				variant: "primary",
				targetRole: "owner",
				nextStep: "awaiting_founder_address",
			},
		],
	},

	owner_rejected: {
		systemMessage:
			"The owner has indicated they no longer need this item. Thank you for your kindness in trying to return it! 🙏",
		options: [],
	},

	awaiting_founder_address: {
		systemMessage:
			"Great news! The owner wants their item back. Finder please select your pickup address where the courier will collect the item:",
		options: [
			{
				key: "cancel_return",
				label: "Cancel - I can't return it anymore",
				variant: "danger",
				targetRole: "founder",
				nextStep: "return_cancelled",
			},
		],
		isAddressStep: true,
		createReturnRecord: true,
	},

	awaiting_owner_address: {
		systemMessage:
			"The finder has shared their pickup location. Owner please select where you'd like the item delivered:",
		options: [],
		isAddressStep: true,
	},

	initiate_delivery: {
		systemMessage:
			"Both addresses are confirmed! Owner, please initiate the delivery process to get your item back on its way. 📦",
		options: [
			{
				key: "initiate_delivery",
				label: "I am initiating the delivery process",
				variant: "primary",
				targetRole: "owner",
				nextStep: "confirming_delivery",
			},
		],
	},

	confirming_delivery: {
		systemMessage:
			"Checking delivery serviceability and preparing your shipment... Please wait while we connect with our delivery partners. 🚚",
		options: [
			{
				key: "cancel_delivery",
				label: "Cancel delivery",
				variant: "danger",
				targetRole: "owner",
				nextStep: "initiate_delivery",
			},
		],
	},

	return_initiated: {
		systemMessage:
			"Excellent! We're arranging the delivery. You'll receive tracking information soon. 📦",
		options: [
			{
				key: "mark_received",
				label: "I've received my item!",
				variant: "primary",
				targetRole: "owner",
				nextStep: "return_completed",
			},
			{
				key: "report_issue",
				label: "Report an issue",
				variant: "danger",
				targetRole: "owner",
				nextStep: "return_initiated",
			},
		],
	},

	return_completed: {
		systemMessage:
			"🎉 Wonderful! The item has been successfully returned. Thank you both for making this happen!",
		options: [],
	},

	return_cancelled: {
		systemMessage:
			"The return has been cancelled. We hope you find another way to reconnect with your item.",
		options: [],
	},
};

/**
 * Get system message template with placeholder replacements
 */
export function getSystemMessage(
	step: ChatStep,
	replacements?: Record<string, string>
): string {
	let message = FLOW_CONFIG[step].systemMessage;
	if (replacements) {
		Object.entries(replacements).forEach(([key, value]) => {
			message = message.replace(new RegExp(`{{${key}}}`, "g"), value);
		});
	}
	return message;
}

/**
 * Get options available for a specific role at a given step
 */
export function getOptionsForRole(
	step: ChatStep,
	role: TargetRole
): FlowOption[] {
	return FLOW_CONFIG[step].options.filter((opt) => opt.targetRole === role);
}

/**
 * Check if an option key is valid for current step and user role
 */
export function isValidOption(
	step: ChatStep,
	role: TargetRole,
	optionKey: string
): boolean {
	const options = getOptionsForRole(step, role);
	return options.some((opt) => opt.key === optionKey);
}

/**
 * Get the next step for a given option key
 */
export function getNextStep(
	step: ChatStep,
	optionKey: string
): ChatStep | null {
	const option = FLOW_CONFIG[step].options.find((opt) => opt.key === optionKey);
	return option?.nextStep ?? null;
}

/**
 * Get the option configuration by key
 */
export function getOptionByKey(
	step: ChatStep,
	optionKey: string
): FlowOption | undefined {
	return FLOW_CONFIG[step].options.find((opt) => opt.key === optionKey);
}

/**
 * Check if the current step requires address selection
 */
export function isAddressStep(step: ChatStep): boolean {
	return FLOW_CONFIG[step]?.isAddressStep ?? false;
}

/**
 * Check if a Return record should be created at this step
 */
export function shouldCreateReturnRecord(step: ChatStep): boolean {
	return FLOW_CONFIG[step]?.createReturnRecord ?? false;
}

/**
 * Get the role that should select an address at this step
 */
export function getAddressSelectingRole(step: ChatStep): TargetRole | null {
	if (step === "awaiting_founder_address") return "founder";
	if (step === "awaiting_owner_address") return "owner";
	return null;
}

/**
 * Check if the chat is in a terminal (closed) state
 */
export function isChatTerminated(step: ChatStep): boolean {
	return ["owner_rejected", "return_completed", "return_cancelled"].includes(
		step
	);
}
