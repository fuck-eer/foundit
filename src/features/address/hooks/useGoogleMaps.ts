"use client";

import { useCallback } from "react";
import { ParsedAddress } from "../types/address";

// Parse Google Place result into our address format
export function parseGooglePlaceResult(
	place: google.maps.places.PlaceResult
): Partial<ParsedAddress> {
	const addressComponents = place.address_components || [];

	const getComponent = (types: string[]): string => {
		const component = addressComponents.find((comp) =>
			types.some((type) => comp.types.includes(type))
		);
		return component?.long_name || "";
	};

	// Build address line 1 from street number and route
	const streetNumber = getComponent(["street_number"]);
	const route = getComponent(["route"]);
	const sublocality = getComponent([
		"sublocality_level_1",
		"sublocality",
		"neighborhood",
	]);

	let addressLine1 = "";
	if (streetNumber && route) {
		addressLine1 = `${streetNumber} ${route}`;
	} else if (route) {
		addressLine1 = route;
	} else if (sublocality) {
		addressLine1 = sublocality;
	} else if (place.name && place.name !== place.formatted_address) {
		addressLine1 = place.name;
	}

	// Build address line 2 from premise, subpremise, or sublocality
	const premise = getComponent(["premise"]);
	const subpremise = getComponent(["subpremise"]);
	let addressLine2 = "";
	if (premise) {
		addressLine2 = subpremise ? `${premise}, ${subpremise}` : premise;
	} else if (sublocality && addressLine1 !== sublocality) {
		addressLine2 = sublocality;
	}

	return {
		addressLine1: addressLine1 || place.formatted_address?.split(",")[0] || "",
		addressLine2: addressLine2 || undefined,
		city: getComponent([
			"locality",
			"administrative_area_level_2",
			"postal_town",
		]),
		state: getComponent(["administrative_area_level_1"]),
		postalCode: getComponent(["postal_code"]),
		country: getComponent(["country"]),
		formattedAddress: place.formatted_address || "",
		placeId: place.place_id,
	};
}

// Reverse geocode coordinates to address
export function useReverseGeocode() {
	const reverseGeocode = useCallback(
		async (
			lat: number,
			lng: number
		): Promise<{
			parsedAddress: Partial<ParsedAddress>;
			formattedAddress: string;
		} | null> => {
			if (typeof google === "undefined") return null;

			const geocoder = new google.maps.Geocoder();

			try {
				const response = await geocoder.geocode({
					location: { lat, lng },
				});

				if (response.results && response.results.length > 0) {
					const result = response.results[0];
					if (!result) return null;
					const parsedAddress = parseGooglePlaceResult(
						result as unknown as google.maps.places.PlaceResult
					);
					return {
						parsedAddress,
						formattedAddress: result.formatted_address || "",
					};
				}
				return null;
			} catch (error) {
				console.error("Reverse geocoding failed:", error);
				return null;
			}
		},
		[]
	);

	return { reverseGeocode };
}

// Geocode address string to coordinates
export function useGeocode() {
	const geocode = useCallback(
		async (address: string): Promise<{ lat: number; lng: number } | null> => {
			if (typeof google === "undefined") return null;

			const geocoder = new google.maps.Geocoder();

			try {
				const response = await geocoder.geocode({ address });

				if (response.results && response.results.length > 0) {
					const result = response.results[0];
					if (!result) return null;
					const location = result.geometry.location;
					return {
						lat: location.lat(),
						lng: location.lng(),
					};
				}
				return null;
			} catch (error) {
				console.error("Geocoding failed:", error);
				return null;
			}
		},
		[]
	);

	return { geocode };
}

// Get current location using browser's geolocation API
export function useCurrentLocation() {
	const getCurrentLocation = useCallback((): Promise<{
		lat: number;
		lng: number;
	}> => {
		return new Promise((resolve, reject) => {
			if (!navigator.geolocation) {
				reject(new Error("Geolocation is not supported by your browser"));
				return;
			}

			navigator.geolocation.getCurrentPosition(
				(position) => {
					resolve({
						lat: position.coords.latitude,
						lng: position.coords.longitude,
					});
				},
				(error) => {
					let message = "Failed to get your location";
					switch (error.code) {
						case error.PERMISSION_DENIED:
							message =
								"Location permission denied. Please enable location access in your browser settings.";
							break;
						case error.POSITION_UNAVAILABLE:
							message = "Location information is unavailable.";
							break;
						case error.TIMEOUT:
							message = "Location request timed out.";
							break;
					}
					reject(new Error(message));
				},
				{
					enableHighAccuracy: true,
					timeout: 10000,
					maximumAge: 0,
				}
			);
		});
	}, []);

	return { getCurrentLocation };
}
