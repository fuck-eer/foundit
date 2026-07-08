"use client";

import { useState, useCallback } from "react";
import { Address, AddressModalMode } from "../types/address";

interface UseAddressModalReturn {
	isOpen: boolean;
	mode: AddressModalMode;
	address: Address | null;
	openCreate: () => void;
	openEdit: (address: Address) => void;
	close: () => void;
}

export function useAddressModal(): UseAddressModalReturn {
	const [isOpen, setIsOpen] = useState(false);
	const [mode, setMode] = useState<AddressModalMode>("create");
	const [address, setAddress] = useState<Address | null>(null);

	const openCreate = useCallback(() => {
		setMode("create");
		setAddress(null);
		setIsOpen(true);
	}, []);

	const openEdit = useCallback((addressToEdit: Address) => {
		setMode("edit");
		setAddress(addressToEdit);
		setIsOpen(true);
	}, []);

	const close = useCallback(() => {
		setIsOpen(false);
		// Reset after animation
		setTimeout(() => {
			setMode("create");
			setAddress(null);
		}, 200);
	}, []);

	return {
		isOpen,
		mode,
		address,
		openCreate,
		openEdit,
		close,
	};
}
