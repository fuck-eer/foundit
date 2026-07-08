"use client";

import { useCallback, useRef, useState } from "react";
import { Autocomplete } from "@react-google-maps/api";
import { Input } from "@/components/ui/input";
import { parseGooglePlaceResult } from "../hooks/useGoogleMaps";
import { ParsedAddress } from "../types/address";
import { cn } from "@/lib/utils";
import { Magnifer } from "@solar-icons/react/ssr";

interface AddressSearchProps {
	onPlaceSelect: (
		parsedAddress: Partial<ParsedAddress>,
		lat: number,
		lng: number
	) => void;
	placeholder?: string;
	className?: string;
	defaultValue?: string;
}

export function AddressSearch({
	onPlaceSelect,
	placeholder = "Search for an address...",
	className,
	defaultValue,
}: AddressSearchProps) {
	const [autocomplete, setAutocomplete] =
		useState<google.maps.places.Autocomplete | null>(null);
	const inputRef = useRef<HTMLInputElement>(null);

	const onLoad = useCallback(
		(autocompleteInstance: google.maps.places.Autocomplete) => {
			setAutocomplete(autocompleteInstance);
		},
		[]
	);

	const onPlaceChanged = useCallback(() => {
		if (autocomplete) {
			const place = autocomplete.getPlace();

			if (place.geometry?.location) {
				const lat = place.geometry.location.lat();
				const lng = place.geometry.location.lng();
				const parsedAddress = parseGooglePlaceResult(place);
				onPlaceSelect(parsedAddress, lat, lng);
			}
		}
	}, [autocomplete, onPlaceSelect]);

	return (
		<Autocomplete
			onLoad={onLoad}
			onPlaceChanged={onPlaceChanged}
			className='z-50 bg-black'
			options={{
				fields: [
					"address_components",
					"formatted_address",
					"geometry",
					"name",
					"place_id",
				],
			}}
		>
			<div className={cn("relative bg-card rounded-lg text-black", className)}>
				<Input
					ref={inputRef}
					type='text'
					placeholder={placeholder}
					defaultValue={defaultValue}
					className='pl-10'
				/>
				<Magnifer className='absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-black' />
			</div>
		</Autocomplete>
	);
}
