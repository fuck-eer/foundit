import type { CourierOption } from "@/services/shiprocket";

export interface ServiceabilityCheckResult {
	success: boolean;
	error?: string;
	data?: {
		isServiceable: boolean;
		couriers: CourierOption[];
		pickupAddress: {
			formatted: string;
			postalCode: string;
		};
		dropAddress: {
			formatted: string;
			postalCode: string;
		};
	};
}

export interface ConfirmDeliveryResult {
	success: boolean;
	error?: string;
	orderId?: string;
	shipmentId?: string;
	awbNumber?: string;
}

export interface DeliveryStatusUpdate {
	shiprocketShipmentId: string;
	status: string;
	awbNumber?: string;
	currentLocation?: string;
	timestamp: string;
}
