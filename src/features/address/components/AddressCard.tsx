"use client";

import { Button } from "@/components/ui/button";
import type { Address } from "../types/address";
import { cn } from "@/lib/utils";
import { useTransition } from "react";
import { setDefaultAddressAction } from "../actions/address";
import { toast } from "sonner";
import {
	Home2,
	Buildings,
	MapPoint,
	Pen,
	TrashBinTrash,
	Star,
} from "@solar-icons/react/ssr";

interface AddressCardProps {
	address: Address;
	onEdit: (address: Address) => void;
	onDelete: (address: Address) => void;
}

export function AddressCard({ address, onEdit, onDelete }: AddressCardProps) {
	const [isPending, startTransition] = useTransition();

	const handleSetDefault = () => {
		if (address.isDefault) return;

		startTransition(async () => {
			const result = await setDefaultAddressAction(address.id);
			if (result && "success" in result && result.success) {
				toast.success("Default address updated");
			} else if (result && "error" in result) {
				toast.error(result.message || "Failed to set default address");
			}
		});
	};

	const getLabelIcon = () => {
		switch (address.label?.toLowerCase()) {
			case "home":
				return <Home2 className='size-5' />;
			case "work":
				return <Buildings className='size-5' />;
			default:
				return <MapPoint className='size-5' />;
		}
	};

	return (
		<div
			className={cn(
				"group relative mainRadialGradient backdrop-blur-lg border border-primary-muted/20 rounded-lg p-4 pb-6 w-full",
				address.isDefault && "border-primary ring-1 ring-primary/20"
			)}
		>
			{/* Default Badge */}
			{address.isDefault && (
				<div className='absolute -bottom-2 right-4 rounded-lg bg-primary-muted px-2 py-0.5 text-xs font-medium text-primary-foreground'>
					Default
				</div>
			)}

			<div className='flex items-start gap-4'>
				{/* Label Icon */}
				<div className='flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-muted/30 text-primary'>
					{getLabelIcon()}
				</div>

				{/* Address Details */}
				<div className='min-w-0 flex-1'>
					<div className='flex items-center gap-2'>
						<h3 className='font-semibold'>{address.label || "Address"}</h3>
					</div>
					<p className='mt-1 text-sm text-muted-foreground'>
						{address.addressLine1}
						{address.addressLine2 && `, ${address.addressLine2}`}
					</p>
					<p className='text-sm text-muted-foreground'>
						{address.city}, {address.state} {address.postalCode}
					</p>
					<p className='text-sm text-muted-foreground'>{address.country}</p>
				</div>

				{/* Actions */}
				<div className='flex shrink-0 items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100'>
					<Button
						variant='ghost'
						size='icon'
						onClick={handleSetDefault}
						disabled={isPending || !!address.isDefault}
						title={address.isDefault ? "Default address" : "Set as default"}
					>
						<Star
							className='size-4'
							weight={address.isDefault ? "Bold" : "Linear"}
							color={address.isDefault ? "#eab308" : undefined}
						/>
					</Button>
					<Button
						variant='ghost'
						className='hover:bg-primary-muted/30 hover:text-primary'
						size='icon'
						onClick={() => onEdit(address)}
						title='Edit address'
					>
						<Pen className='size-4' />
					</Button>
					<Button
						variant='ghost'
						className='hover:bg-primary-muted/30 hover:text-primary'
						size='icon'
						onClick={() => onDelete(address)}
						title='Delete address'
					>
						<TrashBinTrash className='size-4' />
					</Button>
				</div>
			</div>
		</div>
	);
}
