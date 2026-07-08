"use client";

import { useState } from "react";
import type { Address } from "../types/address";
import { AddressCard } from "./AddressCard";
import { AddressModal } from "./AddressModal";
import { DeleteAddressDialog } from "./DeleteAddressDialog";
import { Button } from "@/components/ui/button";
import { AddCircle, MapPoint } from "@solar-icons/react/ssr";
import AddAddressCard from "./AddAddressCard";
import { ca } from "zod/v4/locales";

interface AddressListProps {
	addresses: Address[];
	maxAddresses?: number;
}

const MAX_ADDRESSES = 10;

export function AddressList({
	addresses,
	maxAddresses = MAX_ADDRESSES,
}: AddressListProps) {
	const [isModalOpen, setIsModalOpen] = useState(false);
	const [editingAddress, setEditingAddress] = useState<Address | null>(null);
	const [deletingAddress, setDeletingAddress] = useState<Address | null>(null);

	const canAddMore = addresses.length < maxAddresses;

	const handleAddNew = () => {
		setEditingAddress(null);
		setIsModalOpen(true);
	};

	const handleEdit = (address: Address) => {
		setEditingAddress(address);
		setIsModalOpen(true);
	};

	const handleDelete = (address: Address) => {
		setDeletingAddress(address);
	};

	const handleModalClose = () => {
		setIsModalOpen(false);
		setEditingAddress(null);
	};

	const handleModalSuccess = () => {
		handleModalClose();
	};

	const handleDeleteClose = () => {
		setDeletingAddress(null);
	};

	return (
		<>
			{/* Address Grid */}
			{addresses.length > 0 &&
				addresses.map((address) => (
					<AddressCard
						key={address.id}
						address={address}
						onEdit={handleEdit}
						onDelete={handleDelete}
					/>
				))}
			{canAddMore && <AddAddressCard onClick={handleAddNew} />}

			{/* Max limit warning */}
			{!canAddMore && (
				<p className='text-center text-sm text-muted-foreground'>
					You&apos;ve reached the maximum of {maxAddresses} addresses. Delete an
					address to add a new one.
				</p>
			)}

			{/* Add/Edit Modal */}
			<AddressModal
				open={isModalOpen}
				onOpenChange={setIsModalOpen}
				mode={editingAddress ? "edit" : "add"}
				initialData={editingAddress || undefined}
				onSuccess={handleModalSuccess}
			/>

			{/* Delete Confirmation Dialog */}
			<DeleteAddressDialog
				address={deletingAddress}
				open={!!deletingAddress}
				onOpenChange={(open) => !open && handleDeleteClose()}
				onDeleted={handleDeleteClose}
			/>
		</>
	);
}
