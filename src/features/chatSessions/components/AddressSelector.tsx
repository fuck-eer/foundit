"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { selectAddress } from "../actions/selectOption";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { AddressModal } from "@/features/address/components/AddressModal";
import { AddCircle } from "@solar-icons/react/ssr";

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

interface AddressSelectorProps {
	chatSessionId: string;
	addresses: Address[];
}

const MAX_ADDRESSES = 10;

export function AddressSelector({
	chatSessionId,
	addresses,
}: AddressSelectorProps) {
	const [isPending, startTransition] = useTransition();
	const [isModalOpen, setIsModalOpen] = useState(false);
	const router = useRouter();

	const canAddMore = addresses.length < MAX_ADDRESSES;

	const handleAddressSelect = (addressId: string) => {
		startTransition(async () => {
			const result = await selectAddress(chatSessionId, addressId);

			if (result.success) {
				toast.success("Address selected successfully");
				router.refresh();
			} else {
				toast.error(result.error || "Failed to select address");
			}
		});
	};

	const handleAddressAdded = () => {
		router.refresh();
	};

	const formatAddress = (address: Address) => {
		const parts = [
			address.addressLine1,
			address.addressLine2,
			`${address.city}, ${address.state} ${address.postalCode}`,
			address.country,
		].filter(Boolean);
		return parts.join(", ");
	};

	if (addresses.length === 0) {
		return (
			<>
				<div className='flex flex-col items-center gap-4 py-4'>
					<p className='text-muted-foreground text-sm'>
						You don&apos;t have any saved addresses.
					</p>
					<Button onClick={() => setIsModalOpen(true)} variant='greenMuted'>
						<AddCircle className='mr-2 size-4' />
						Add New Address
					</Button>
				</div>
				<AddressModal
					open={isModalOpen}
					onOpenChange={setIsModalOpen}
					mode='add'
					onSuccess={handleAddressAdded}
				/>
			</>
		);
	}

	return (
		<>
			<div className='flex flex-col gap-4 w-full mx-auto'>
				<p className='text-sm text-muted-foreground text-center'>
					Select an address and proceed with the process:
				</p>
				<div className='flex flex-row gap-4 w-full overflow-x-auto no-scrollbar'>
					{addresses.map((address) => (
						<button
							key={address.id}
							onClick={() => handleAddressSelect(address.id)}
							disabled={isPending}
							className={cn(
								"p-4 rounded-lg border border-border/50 text-left transition-all",
								"hover:border-primary/50 hover:bg-muted/30",
								"disabled:opacity-50 disabled:cursor-not-allowed min-w-[200px]",
								address.isDefault && "border-primary/30 bg-primary/5"
							)}
						>
							<div className='flex items-center justify-between mb-1'>
								<span className='font-medium text-sm'>
									{address.label || "Address"}
								</span>
								{address.isDefault && (
									<span className='text-xs text-primary bg-primary/10 px-2 py-0.5 rounded'>
										Default
									</span>
								)}
							</div>
							<p className='text-xs text-muted-foreground'>
								{formatAddress(address)}
							</p>
						</button>
					))}
				</div>
				{canAddMore && (
					<div className='flex justify-center'>
						<Button
							onClick={() => setIsModalOpen(true)}
							variant='outline'
							size='sm'
						>
							<AddCircle className='mr-2 size-4' />
							Add New Address
						</Button>
					</div>
				)}
			</div>
			<AddressModal
				open={isModalOpen}
				onOpenChange={setIsModalOpen}
				mode='add'
				onSuccess={handleAddressAdded}
			/>
		</>
	);
}
