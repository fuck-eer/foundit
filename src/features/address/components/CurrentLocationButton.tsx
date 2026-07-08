"use client";

import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { useCurrentLocation, useReverseGeocode } from "../hooks/useGoogleMaps";
import { ParsedAddress } from "../types/address";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Hourglass, Target } from "@solar-icons/react/ssr";

interface CurrentLocationButtonProps {
	onLocationFound: (
		lat: number,
		lng: number,
		parsedAddress: Partial<ParsedAddress>
	) => void;
	disabled?: boolean;
	className?: string;
}

export function CurrentLocationButton({
	onLocationFound,
	disabled,
	className,
}: CurrentLocationButtonProps) {
	const [isLoading, setIsLoading] = useState(false);
	const { getCurrentLocation } = useCurrentLocation();
	const { reverseGeocode } = useReverseGeocode();

	const handleClick = useCallback(async () => {
		setIsLoading(true);
		try {
			// Get current GPS coordinates
			const coords = await getCurrentLocation();

			// Reverse geocode to get address
			const result = await reverseGeocode(coords.lat, coords.lng);

			if (result) {
				onLocationFound(coords.lat, coords.lng, result.parsedAddress);
				toast.success("Location found!");
			} else {
				// Still pass coordinates even if reverse geocoding fails
				onLocationFound(coords.lat, coords.lng, {});
				toast.info(
					"Location found, but couldn't get the address. Please fill in manually."
				);
			}
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Failed to get location"
			);
		} finally {
			setIsLoading(false);
		}
	}, [getCurrentLocation, reverseGeocode, onLocationFound]);

	return (
		<Button
			type='button'
			variant={isLoading ? "outlineMuted" : "default"}
			onClick={handleClick}
			disabled={disabled || isLoading}
			className={cn("gap-2", isLoading && "bg-muted text-white", className)}
		>
			{isLoading ? (
				<>
					<Hourglass />
					<span>Getting location...</span>
				</>
			) : (
				<>
					<Target />
					<span>Use Current Location</span>
				</>
			)}
		</Button>
	);
}
