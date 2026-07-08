"use client";

import { useState, useCallback, useRef, useTransition, useEffect } from "react";
import { useJsApiLoader } from "@react-google-maps/api";
import { Button } from "@/components/ui/button";
import { AddressMap } from "./AddressMap";
import { AddressSearch } from "./AddressSearch";
import { CurrentLocationButton } from "./CurrentLocationButton";
import { AddressForm, AddressFormRef, AddressFormValues } from "./AddressForm";
import { Address, AddressModalMode, ParsedAddress } from "../types/address";
import { env } from "@/data/env/client";
import { toast } from "sonner";
import { addAddressAction, updateAddressAction } from "../actions/address";
import Modal from "@/components/ui/Modal";

const libraries: ("places" | "geometry")[] = ["places"];

interface AddressModalProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	mode: AddressModalMode;
	initialData?: Address;
	onSuccess?: () => void;
}

export function AddressModal({
	open,
	onOpenChange,
	mode,
	initialData,
	onSuccess,
}: AddressModalProps) {
	const [isPending, startTransition] = useTransition();
	const [coordinates, setCoordinates] = useState<{
		lat: number;
		lng: number;
	} | null>(null);

	const formRef = useRef<AddressFormRef>(null);

	const { isLoaded } = useJsApiLoader({
		googleMapsApiKey: env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY,
		libraries,
	});

	// Sync coordinates when initialData changes or modal opens
	useEffect(() => {
		if (open) {
			if (initialData?.latitude && initialData?.longitude) {
				setCoordinates({
					lat: initialData.latitude,
					lng: initialData.longitude,
				});
			} else {
				setCoordinates(null);
			}
		}
	}, [open, initialData]);

	// Handle location change from map
	const handleLocationChange = useCallback(async (lat: number, lng: number) => {
		setCoordinates({ lat, lng });
		formRef.current?.setValue("latitude", lat);
		formRef.current?.setValue("longitude", lng);
	}, []);

	// Handle place selection from search
	const handlePlaceSelect = useCallback(
		(parsedAddress: Partial<ParsedAddress>, lat: number, lng: number) => {
			setCoordinates({ lat, lng });

			// Update form fields
			if (parsedAddress.addressLine1) {
				formRef.current?.setValue("addressLine1", parsedAddress.addressLine1);
			}
			if (parsedAddress.addressLine2) {
				formRef.current?.setValue("addressLine2", parsedAddress.addressLine2);
			}
			if (parsedAddress.city) {
				formRef.current?.setValue("city", parsedAddress.city);
			}
			if (parsedAddress.state) {
				formRef.current?.setValue("state", parsedAddress.state);
			}
			if (parsedAddress.postalCode) {
				formRef.current?.setValue("postalCode", parsedAddress.postalCode);
			}
			if (parsedAddress.country) {
				formRef.current?.setValue("country", parsedAddress.country);
			}
			if (parsedAddress.formattedAddress) {
				formRef.current?.setValue(
					"formattedAddress",
					parsedAddress.formattedAddress
				);
			}
			if (parsedAddress.placeId) {
				formRef.current?.setValue("placeId", parsedAddress.placeId);
			}
			formRef.current?.setValue("latitude", lat);
			formRef.current?.setValue("longitude", lng);
		},
		[]
	);

	// Handle current location found
	const handleLocationFound = useCallback(
		(lat: number, lng: number, parsedAddress: Partial<ParsedAddress>) => {
			handlePlaceSelect(parsedAddress, lat, lng);
		},
		[handlePlaceSelect]
	);

	// Handle form submission
	const handleSubmit = async (data: AddressFormValues): Promise<void> => {
		startTransition(async () => {
			try {
				let result;
				if (mode === "add") {
					result = await addAddressAction(data);
				} else {
					if (!initialData?.id) {
						toast.error("Address ID is required for update");
						return;
					}
					result = await updateAddressAction(initialData.id, data);
				}

				if (result && "success" in result && result.success) {
					toast.success(
						mode === "add"
							? "Address added successfully!"
							: "Address updated successfully!"
					);
					onSuccess?.();
					onOpenChange(false);
				} else if (result && "error" in result) {
					toast.error(result.message || "Failed to save address");
				}
			} catch (error) {
				toast.error(
					error instanceof Error ? error.message : "Failed to save address"
				);
			}
		});
	};

	// Default values for form
	const defaultValues: Partial<AddressFormValues> = initialData
		? {
				label: initialData.label ?? "",
				addressLine1: initialData.addressLine1,
				addressLine2: initialData.addressLine2 ?? "",
				city: initialData.city,
				state: initialData.state,
				postalCode: initialData.postalCode,
				country: initialData.country,
				latitude: initialData.latitude ?? undefined,
				longitude: initialData.longitude ?? undefined,
				formattedAddress: initialData.formattedAddress ?? "",
				placeId: initialData.placeId ?? "",
				isDefault: initialData.isDefault ?? false,
		  }
		: {
				isDefault: false,
		  };

	return (
		<Modal
			isOpen={open}
			onOpenChange={onOpenChange}
			classes={{
				_dialogContent:
					"flex flex-row justify-start px-0 py-0 !overflow-hidden !max-w-[70vw] !min-w-[54rem] w-[45vw] !max-h-[70vh] h-max gap-0",
				_dialogHeader: "",
				_dialogFooter: "",
			}}
			withoutCloseButton
			removeX
		>
			{!isLoaded ? (
				<div className='flex items-center justify-center w-full h-64'>
					<div className='text-muted-foreground'>Loading maps...</div>
				</div>
			) : (
				<>
					<div className='relative min-w-[48%] max-w-[50%] flex flex-col justify-start items-stretch'>
						<AddressSearch
							className='absolute top-4 left-4 right-4 z-10'
							key={`search-${initialData?.id ?? "new"}`}
							onPlaceSelect={handlePlaceSelect}
							defaultValue={initialData?.formattedAddress ?? ""}
						/>
						<AddressMap
							latitude={coordinates?.lat}
							longitude={coordinates?.lng}
							onLocationChange={handleLocationChange}
						/>
						<CurrentLocationButton
							className='absolute bottom-4 left-4 z-10'
							onLocationFound={handleLocationFound}
							disabled={isPending}
						/>
					</div>

					<div className='flex flex-col gap-6 overflow-y-auto px-6 grow no-scrollbar'>
						<div className='flex border-b border-muted pb-2 sticky pt-4 top-0 bg-background z-10'>
							<h6 className='font-semibold'>Enter Complete Address</h6>
						</div>

						{/* Address Form */}
						<AddressForm
							key={`form-${initialData?.id ?? "new"}`}
							ref={formRef}
							onSubmit={handleSubmit}
							defaultValues={defaultValues}
							isSubmitting={isPending}
						/>
						<div className='flex flex-row justify-between gap-4 pb-4 sticky bottom-0 bg-background border-t border-muted pt-2'>
							<Button
								type='button'
								variant='ghost'
								className='w-1/4'
								onClick={() => onOpenChange(false)}
								disabled={isPending}
							>
								Cancel
							</Button>
							<Button
								type='submit'
								className='grow'
								form='address-form'
								disabled={isPending}
							>
								{isPending
									? "Saving..."
									: mode === "add"
									? "Add Address"
									: "Save Changes"}
							</Button>
						</div>
					</div>
				</>
			)}
		</Modal>
	);
}
