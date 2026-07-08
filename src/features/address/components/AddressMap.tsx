"use client";

import { GoogleMap, Marker } from "@react-google-maps/api";
import { useCallback, useEffect, useState } from "react";
import { DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM } from "../types/address";
import { cn } from "@/lib/utils";

interface AddressMapProps {
	latitude?: number | null;
	longitude?: number | null;
	onLocationChange: (lat: number, lng: number) => void;
	className?: string;
}

const mapContainerStyle = {
	width: "100%",
	height: "100%",
};

const mapOptions: google.maps.MapOptions = {
	disableDefaultUI: false,
	zoomControl: false,
	streetViewControl: false,
	mapTypeControl: false,
	fullscreenControl: false,
	clickableIcons: false,
	styles: [
		{
			stylers: [{ saturation: -20, lightness: 20 }],
		},
	],
};

export function AddressMap({
	latitude,
	longitude,
	onLocationChange,
	className,
}: AddressMapProps) {
	const [map, setMap] = useState<google.maps.Map | null>(null);
	const [markerPosition, setMarkerPosition] =
		useState<google.maps.LatLngLiteral>({
			lat: latitude ?? DEFAULT_MAP_CENTER.lat,
			lng: longitude ?? DEFAULT_MAP_CENTER.lng,
		});

	// Update marker position when props change
	useEffect(() => {
		if (latitude != null && longitude != null) {
			const newPosition = { lat: latitude, lng: longitude };
			setMarkerPosition(newPosition);
			if (map) {
				map.panTo(newPosition);
			}
		}
	}, [latitude, longitude, map]);

	const onLoad = useCallback((map: google.maps.Map) => {
		setMap(map);
	}, []);

	const onUnmount = useCallback(() => {
		setMap(null);
	}, []);

	const handleMarkerDragEnd = useCallback(
		(e: google.maps.MapMouseEvent) => {
			if (e.latLng) {
				const lat = e.latLng.lat();
				const lng = e.latLng.lng();
				setMarkerPosition({ lat, lng });
				onLocationChange(lat, lng);
			}
		},
		[onLocationChange]
	);

	const handleMapClick = useCallback(
		(e: google.maps.MapMouseEvent) => {
			if (e.latLng) {
				const lat = e.latLng.lat();
				const lng = e.latLng.lng();
				setMarkerPosition({ lat, lng });
				onLocationChange(lat, lng);
			}
		},
		[onLocationChange]
	);

	return (
		<div
			className={cn("w-full h-full min-h-[250px] overflow-hidden", className)}
		>
			<GoogleMap
				mapContainerStyle={mapContainerStyle}
				center={markerPosition}
				zoom={DEFAULT_MAP_ZOOM}
				onLoad={onLoad}
				onUnmount={onUnmount}
				onClick={handleMapClick}
				options={mapOptions}
			>
				<Marker
					position={markerPosition}
					draggable={true}
					onDragEnd={handleMarkerDragEnd}
					animation={google.maps.Animation.DROP}
					icon={{
						url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(
							'<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24"><path fill="#fe7d5b" d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg>'
						)}`,
						scaledSize: new google.maps.Size(40, 40),
						anchor: new google.maps.Point(20, 40),
					}}
				/>
			</GoogleMap>
		</div>
	);
}
