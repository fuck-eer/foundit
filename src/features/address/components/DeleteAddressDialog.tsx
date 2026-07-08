"use client";

import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useTransition } from "react";
import { deleteAddressAction } from "../actions/address";
import { toast } from "sonner";
import type { Address } from "../types/address";
import Modal from "@/components/ui/Modal";

interface DeleteAddressDialogProps {
	address: Address | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onDeleted?: () => void;
}

export function DeleteAddressDialog({
	address,
	open,
	onOpenChange,
	onDeleted,
}: DeleteAddressDialogProps) {
	const [isPending, startTransition] = useTransition();

	const handleDelete = () => {
		if (!address) return;

		startTransition(async () => {
			const result = await deleteAddressAction(address.id);
			if (result && "success" in result && result.success) {
				toast.success("Address deleted successfully");
				onOpenChange(false);
				onDeleted?.();
			} else if (result && "error" in result) {
				toast.error(result.message || "Failed to delete address");
			}
		});
	};

	return (
		<Modal
			isOpen={open}
			onOpenChange={onOpenChange}
			title='Delete Address'
			subTitle='Are you sure you want to delete this address? This action can be undone by contacting support.'
			actionButton={
				<Button
					variant='destructive'
					onClick={handleDelete}
					disabled={isPending}
				>
					{isPending ? "Deleting..." : "Delete Address"}
				</Button>
			}
		>
			{address && (
				<div className='rounded-md border border-muted bg-muted/50 px-4 py-2'>
					<p className='font-medium text-primary'>
						{address.label || "Address"}
					</p>
					<p className='text-sm text-muted-foreground'>
						{address.addressLine1}
						{address.addressLine2 && `, ${address.addressLine2}`}
					</p>
					<p className='text-sm text-muted-foreground'>
						{address.city}, {address.state} {address.postalCode}
					</p>
				</div>
			)}
		</Modal>
	);
}
