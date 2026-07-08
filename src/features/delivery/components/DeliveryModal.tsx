"use client";

/**
 * DeliveryModal Component
 *
 * A multi-step modal for initiating hyperlocal delivery of lost items.
 * This component guides users through the delivery booking process:
 *
 * 1. **Loading**: Check serviceability between pickup and delivery addresses
 * 2. **Serviceability**: Display available couriers with rates for selection
 * 3. **Confirming**: Show confirmation while order is being created
 * 4. **Success**: Display tracking number and confirm delivery initiation
 * 5. **Error**: Show error message if any step fails
 *
 * @module features/delivery/components/DeliveryModal
 *
 * @example
 * ```tsx
 * <DeliveryModal
 *   chatSessionId="chat-123"
 *   isOpen={isDeliveryModalOpen}
 *   onOpenChange={setIsDeliveryModalOpen}
 * />
 * ```
 */

import { useState, useTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import Modal from "@/components/ui/Modal";
import { Button } from "@/components/ui/button";

import { checkDeliveryServiceability } from "../actions/checkServiceability";
import { confirmAndCreateDeliveryOrder } from "../actions/confirmAndCreateOrder";
import type { CourierOption } from "@/services/shiprocket";
import { createBilling } from "@/features/billing/actions/billing";
import { Bill } from "@solar-icons/react/ssr";

/**
 * Props for the DeliveryModal component.
 */
interface DeliveryModalProps {
	/** ID of the chat session to create delivery for */
	chatSessionId: string;
	/** Whether the modal is currently open */
	isOpen: boolean;
	/** Callback when modal open state changes */
	onOpenChange: (open: boolean) => void;
}

/** Internal modal step states */
type ModalStep =
	| "loading"
	| "serviceability"
	| "confirming"
	| "success"
	| "error";

/** Data returned from serviceability check */
interface ServiceabilityData {
	isServiceable: boolean;
	couriers: CourierOption[];
	pickupAddress: {
		formatted: string;
		postalCode: string;
	};
	dropAddress: {
		formatted: string;
		postalCode: string;
	};
}

/**
 * Multi-step delivery booking modal.
 *
 * @param props - Component props
 * @param props.chatSessionId - Chat session ID for the delivery
 * @param props.isOpen - Modal visibility state
 * @param props.onOpenChange - Callback to update modal visibility
 */
export function DeliveryModal({
	chatSessionId,
	isOpen,
	onOpenChange,
}: DeliveryModalProps) {
	const router = useRouter();
	const [isPending, startTransition] = useTransition();
	const [step, setStep] = useState<ModalStep>("loading");
	const [serviceabilityData, setServiceabilityData] =
		useState<ServiceabilityData | null>(null);
	const [selectedCourier, setSelectedCourier] = useState<CourierOption | null>(
		null,
	);
	const [error, setError] = useState<string | null>(null);
	const [paymentMethod, setPaymentMethod] = useState<"card" | "upi">("upi");
	const [billingResult, setBillingResult] = useState<{
		returnId?: string;
		billingId?: string;
		totalPayable?: number;
	} | null>(null);

	// Check serviceability when modal opens
	useEffect(() => {
		if (isOpen) {
			checkServiceabilityHandler();
		} else {
			// Reset state when closing
			setStep("loading");
			setServiceabilityData(null);
			setSelectedCourier(null);
			setError(null);
			setBillingResult(null);
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [isOpen]);

	const checkServiceabilityHandler = () => {
		startTransition(async () => {
			setStep("loading");
			setError(null);

			const result = await checkDeliveryServiceability(chatSessionId);

			if (!result.success) {
				setError(result.error || "Failed to check serviceability");
				setStep("error");
				return;
			}

			if (!result.data?.isServiceable) {
				setError(
					"Delivery is not serviceable in this area. Please check if the addresses have valid coordinates.",
				);
				setStep("error");
				return;
			}

			setServiceabilityData(result.data);
			// Auto-select first courier
			if (result.data.couriers.length > 0) {
				setSelectedCourier(result.data.couriers[0]!);
			}
			setStep("serviceability");
		});
	};

	const handleInitiateDelivery = () => {
		startTransition(async () => {
			setStep("confirming");

			const result = await createBilling({
				chatSessionId,
				deliveryCharge: selectedCourier?.rates || 0,
				paymentMethod,
				rewardAmount: 50,
			});

			if (!result.success) {
				setError(result.error || "Failed to create billing order");
				setStep("error");
				return;
			}

			setBillingResult({
				returnId: result.returnId,
				billingId: result.id,
				totalPayable: result.totalPayable,
			});
			setStep("success");
			toast.success("Total Payable amount calculated successfully!");
			router.refresh();
		});
	};

	const renderContent = () => {
		switch (step) {
			case "loading":
				return (
					<div className='flex flex-col items-center justify-center py-8 gap-4'>
						<div className='animate-spin rounded-full h-12 w-12 border-b-2 border-primary'></div>
						<p className='text-muted-foreground'>
							Checking delivery options...
						</p>
					</div>
				);

			case "serviceability":
				return (
					<div className='flex flex-col gap-6'>
						{/* Address Summary */}
						<div className='grid gap-4'>
							<div className='p-4 rounded-lg bg-muted/50 border border-muted'>
								<p className='text-sm text-muted-foreground mb-1'>
									Pickup Location (Finder)
								</p>
								<p className='text-sm font-medium'>
									{serviceabilityData?.pickupAddress.formatted}
								</p>
								<p className='text-xs text-muted-foreground'>
									Pincode: {serviceabilityData?.pickupAddress.postalCode}
								</p>
							</div>
							<div className='p-4 rounded-lg bg-muted/50 border border-muted'>
								<p className='text-sm text-muted-foreground mb-1'>
									Drop Location (You)
								</p>
								<p className='text-sm font-medium'>
									{serviceabilityData?.dropAddress.formatted}
								</p>
								<p className='text-xs text-muted-foreground'>
									Pincode: {serviceabilityData?.dropAddress.postalCode}
								</p>
							</div>
						</div>

						{/* Courier Options */}
						<div>
							<p className='text-sm font-medium mb-3'>Available Couriers</p>
							<div className='space-y-2'>
								{serviceabilityData?.couriers.map((courier, index) => (
									<button
										key={index}
										onClick={() => setSelectedCourier(courier)}
										className={`w-full p-4 rounded-lg border text-left transition-all ${
											selectedCourier?.courier_name === courier.courier_name
												? "border-primary bg-primary/10"
												: "border-muted hover:border-primary/50"
										}`}
									>
										<div className='flex justify-between items-center'>
											<span className='font-medium'>
												{courier.courier_name}
											</span>
											<span className='text-primary font-semibold'>
												₹{courier.rates.toFixed(2)}
											</span>
										</div>
									</button>
								))}
							</div>
						</div>

						{/* Payment Method */}
						<div>
							<p className='text-sm font-medium mb-3'>Payment Method</p>
							<div className='flex gap-3'>
								<button
									onClick={() => setPaymentMethod("card")}
									className={`flex-1 p-3 rounded-lg border transition-all ${
										paymentMethod === "card"
											? "border-primary bg-primary/10"
											: "border-muted hover:border-primary/50"
									}`}
								>
									<span className='text-sm font-medium'>Card</span>
								</button>
								<button
									onClick={() => setPaymentMethod("upi")}
									className={`flex-1 p-3 rounded-lg border transition-all ${
										paymentMethod === "upi"
											? "border-primary bg-primary/10"
											: "border-muted hover:border-primary/50"
									}`}
								>
									<span className='text-sm font-medium'>UPI</span>
								</button>
							</div>
						</div>

						{/* Confirm Button */}
						<Button
							onClick={handleInitiateDelivery}
							disabled={!selectedCourier || isPending}
							className='w-full'
						>
							{isPending
								? "Calculating payable Amount..."
								: `Confirm Delivery (₹${selectedCourier?.rates.toFixed(2) || "0"}) + other charges`}
						</Button>
					</div>
				);

			case "confirming":
				return (
					<div className='flex flex-col items-center justify-center py-8 gap-4'>
						<div className='animate-spin rounded-full h-12 w-12 border-b-2 border-primary'></div>
						<p className='text-muted-foreground'>
							Creating your delivery order...
						</p>
						<p className='text-sm text-muted-foreground'>
							Please don&apos;t close this window
						</p>
					</div>
				);

			case "success":
				return (
					<div className='flex flex-col items-center justify-center py-8 gap-4'>
						<div className='w-16 h-16 rounded-full bg-chart-2/20 flex items-center justify-center'>
							<Bill className='w-8 h-8 text-chart-2' />
						</div>
						<h3 className='text-lg font-semibold'>Billing Created!</h3>
						<div className='text-center text-sm text-muted-foreground space-y-1'>
							<p>Return ID: {billingResult?.returnId}</p>
							<p>Billing ID: {billingResult?.billingId}</p>
							<p>Total Payable: ₹{billingResult?.totalPayable}</p>
						</div>
						<p className='text-sm text-muted-foreground text-center'>
							Your delivery order has been created successfully. Please proceed
							to payment to complete the process. Once payment is confirmed, the
							delivery will be initiated and you will receive tracking details.
						</p>
						<Button onClick={() => onOpenChange(false)} className='w-full mt-4'>
							Close
						</Button>
					</div>
				);

			case "error":
				return (
					<div className='flex flex-col items-center justify-center py-8 gap-4'>
						<div className='w-16 h-16 rounded-full bg-destructive/20 flex items-center justify-center'>
							<svg
								className='w-8 h-8 text-destructive'
								fill='none'
								stroke='currentColor'
								viewBox='0 0 24 24'
							>
								<path
									strokeLinecap='round'
									strokeLinejoin='round'
									strokeWidth={2}
									d='M6 18L18 6M6 6l12 12'
								/>
							</svg>
						</div>
						<h3 className='text-lg font-semibold'>Something went wrong</h3>
						<p className='text-sm text-muted-foreground text-center'>{error}</p>
						<div className='flex gap-3 w-full mt-4'>
							<Button
								variant='outline'
								onClick={() => onOpenChange(false)}
								className='flex-1'
							>
								Cancel
							</Button>
							<Button onClick={checkServiceabilityHandler} className='flex-1'>
								Retry
							</Button>
						</div>
					</div>
				);

			default:
				return null;
		}
	};

	return (
		<Modal
			isOpen={isOpen}
			onOpenChange={onOpenChange}
			title={
				step === "success"
					? "🎉 Success"
					: step === "error"
						? "Error"
						: "Initiate Delivery"
			}
			subTitle={
				step === "serviceability"
					? "Review delivery details and confirm"
					: undefined
			}
			withoutFooter
		>
			{renderContent()}
		</Modal>
	);
}
