/**
 * Shiprocket Hyperlocal Delivery Service
 *
 * This module handles all Shiprocket API interactions for the FoundIt app.
 * It provides automatic token management, serviceability checking, order
 * creation, and AWB assignment for hyperlocal deliveries.
 *
 * @module services/shiprocket
 *
 * @example
 * // Check if delivery is possible between two addresses
 * const result = await checkServiceability({
 *   pickupLatitude: 28.5,
 *   pickupLongitude: 77.0,
 *   pickupPostcode: "122001",
 *   deliveryLatitude: 28.4,
 *   deliveryLongitude: 77.1,
 *   deliveryPostcode: "122002",
 * });
 *
 * @example
 * // Create a delivery order
 * const order = await createOrder({
 *   orderId: "unique-order-id",
 *   pickupAddress: {...},
 *   deliveryAddress: {...},
 *   courierId: 123,
 *   paymentMethod: "COD",
 *   itemValue: 1000,
 * });
 */

import { env } from "@/data/env/server";
import { db } from "@/drizzle/db";
import { ShiprocketTokensTable } from "@/drizzle/schema";
import { desc } from "drizzle-orm";

/** Base URL for all Shiprocket API calls */
const SHIPROCKET_API_BASE = "https://apiv2.shiprocket.in/v1/external";

/** Refresh token 1 minute before actual expiry to avoid race conditions */
const TOKEN_EXPIRY_BUFFER = 1 * 60 * 1000;

/** Shiprocket tokens are valid for 10 days from generation */
const TOKEN_VALIDITY_DAYS = 10;

// ============================================
// TOKEN MANAGEMENT
// ============================================

export interface ShiprocketAuthResponse {
	company_id: number;
	token: string;
	created_at: string;
	email: string;
	first_name: string;
	id: number;
	last_name: string;
}

/**
 * Generate a fresh Shiprocket authentication token.
 *
 * This is called automatically by {@link getValidToken} when no valid
 * token exists or the current token is about to expire.
 *
 * @throws {Error} If SHIPROCKET_API_EMAIL or SHIPROCKET_API_PASSWORD env vars are missing
 * @throws {Error} If the Shiprocket API returns an error response
 * @returns Fresh authentication token and company details
 */
async function generateToken(): Promise<ShiprocketAuthResponse> {
	if (!env.SHIPROCKET_API_EMAIL || !env.SHIPROCKET_API_PASSWORD) {
		throw new Error(
			"Shiprocket API credentials not configured. Please set SHIPROCKET_API_EMAIL and SHIPROCKET_API_PASSWORD environment variables."
		);
	}

	const response = await fetch(`${SHIPROCKET_API_BASE}/auth/login`, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
		},
		body: JSON.stringify({
			email: env.SHIPROCKET_API_EMAIL,
			password: env.SHIPROCKET_API_PASSWORD,
		}),
	});

	if (!response.ok) {
		const errorText = await response.text();
		throw new Error(`Failed to generate Shiprocket token: ${errorText}`);
	}

	const data = (await response.json()) as ShiprocketAuthResponse;
	return data;
}

// In-memory lock to prevent concurrent token generation
let tokenGenerationPromise: Promise<string> | null = null;

/**
 * Get a valid Shiprocket authentication token, refreshing if necessary.
 *
 * This function implements a double-check locking pattern to prevent
 * race conditions when multiple requests try to refresh the token
 * simultaneously. The token is cached in the database and shared
 * across all server instances.
 *
 * @throws {Error} If token generation fails
 * @returns Valid authentication token string
 *
 * @example
 * const token = await getValidToken();
 * // Use token in Authorization header
 * headers: { Authorization: `Bearer ${token}` }
 */
export async function getValidToken(): Promise<string> {
	// Check if token exists and is still valid
	const existingToken = await db.query.ShiprocketTokensTable.findFirst({
		orderBy: desc(ShiprocketTokensTable.createdAt),
	});

	const now = new Date();

	if (existingToken) {
		const expiresAt = new Date(existingToken.expiresAt);
		// Check if token is still valid (with buffer)
		if (expiresAt.getTime() - now.getTime() > TOKEN_EXPIRY_BUFFER) {
			return existingToken.token;
		}
	}

	// If another request is already generating a token, wait for it
	if (tokenGenerationPromise) {
		return tokenGenerationPromise;
	}

	// Generate new token with lock
	tokenGenerationPromise = (async () => {
		try {
			// Double-check after acquiring lock (another request might have refreshed)
			const freshCheck = await db.query.ShiprocketTokensTable.findFirst({
				orderBy: desc(ShiprocketTokensTable.createdAt),
			});

			if (freshCheck) {
				const freshExpiresAt = new Date(freshCheck.expiresAt);
				if (freshExpiresAt.getTime() - Date.now() > TOKEN_EXPIRY_BUFFER) {
					return freshCheck.token;
				}
			}

			// Generate new token
			const authResponse = await generateToken();

			// Calculate expiration (10 days from now)
			const expiresAt = new Date(
				Date.now() + TOKEN_VALIDITY_DAYS * 24 * 60 * 60 * 1000
			);

			// Store new token in database
			await db.insert(ShiprocketTokensTable).values({
				token: authResponse.token,
				companyId: String(authResponse.company_id),
				expiresAt,
			});

			return authResponse.token;
		} finally {
			tokenGenerationPromise = null;
		}
	})();

	return tokenGenerationPromise;
}

// ============================================
// SERVICEABILITY CHECK
// ============================================

export interface CourierOption {
	/** Name of the courier service (e.g., "Shadowfax", "Dunzo") */
	courier_name: string;
	/** Delivery rate in INR */
	rates: number;
}

export interface ServiceabilityResponse {
	/** Whether delivery is serviceable between the two addresses */
	status: boolean;
	/** Available courier options with their rates */
	data: CourierOption[];
}

export interface ServiceabilityParams {
	/** Pickup location latitude */
	pickupLatitude: number;
	/** Pickup location longitude */
	pickupLongitude: number;
	/** Pickup location postal code */
	pickupPostcode: string;
	/** Delivery location latitude */
	deliveryLatitude: number;
	/** Delivery location longitude */
	deliveryLongitude: number;
	/** Delivery location postal code */
	deliveryPostcode: string;
}

/**
 * Check if hyperlocal delivery is serviceable between two addresses.
 *
 * This checks with Shiprocket's courier partners to see if delivery
 * is possible and returns available couriers with their rates.
 *
 * @param params - Pickup and delivery coordinates with postal codes
 * @throws {Error} If API call fails
 * @returns Available couriers with delivery rates
 *
 * @example
 * const result = await checkServiceability({
 *   pickupLatitude: 28.5,
 *   pickupLongitude: 77.0,
 *   pickupPostcode: "122001",
 *   deliveryLatitude: 28.4,
 *   deliveryLongitude: 77.1,
 *   deliveryPostcode: "122002",
 * });
 *
 * if (result.status && result.data.length > 0) {
 *   console.log("Available couriers:", result.data);
 * }
 */
export async function checkServiceability(
	params: ServiceabilityParams
): Promise<ServiceabilityResponse> {
	const token = await getValidToken();

	const queryParams = new URLSearchParams({
		pickup_postcode: params.pickupPostcode,
		delivery_postcode: params.deliveryPostcode,
		is_new_hyperlocal: "1",
		lat_from: String(params.pickupLatitude),
		long_from: String(params.pickupLongitude),
		lat_to: String(params.deliveryLatitude),
		long_to: String(params.deliveryLongitude),
	});

	const response = await fetch(
		`${SHIPROCKET_API_BASE}/courier/serviceability?${queryParams.toString()}`,
		{
			method: "GET",
			headers: {
				"Content-Type": "application/json",
				Authorization: `Bearer ${token}`,
			},
		}
	);

	if (!response.ok) {
		const errorText = await response.text();
		throw new Error(`Serviceability check failed: ${errorText}`);
	}

	const data = (await response.json()) as ServiceabilityResponse;
	return data;
}

// ============================================
// CREATE ORDER
// ============================================

export interface CreateOrderResponse {
	/** Shiprocket order ID */
	order_id: number;
	/** Shiprocket shipment ID (used for tracking) */
	shipment_id: number;
	/** Order creation status message */
	status: string;
	/** HTTP-like status code */
	status_code: number;
}

export interface OrderItem {
	/** Item name */
	name: string;
	/** Stock Keeping Unit identifier */
	sku: string;
	/** Quantity of items */
	units: number;
	/** Price per unit in INR */
	selling_price: number;
}

export interface CreateOrderPayload {
	/** Unique order identifier from your system */
	orderId: string;
	/** Order creation date in YYYY-MM-DD format */
	orderDate: string;
	/** Pickup location name (must match Shiprocket dashboard) */
	pickupLocation: string;
	/** Optional channel identifier */
	channelId?: string;
	/** Billing customer first name */
	billingCustomerName: string;
	/** Billing customer last name */
	billingLastName?: string;
	/** Billing street address */
	billingAddress: string;
	/** Billing address line 2 */
	billingAddress2?: string;
	/** Billing city */
	billingCity: string;
	/** Billing postal code */
	billingPincode: string;
	/** Billing state */
	billingState: string;
	/** Billing country (usually "India") */
	billingCountry: string;
	/** Billing email address */
	billingEmail: string;
	/** Billing phone number (10 digits) */
	billingPhone: string;
	/** Whether shipping address is same as billing */
	shippingIsBilling: boolean;
	/** Shipping customer first name */
	shippingCustomerName?: string;
	/** Shipping customer last name */
	shippingLastName?: string;
	/** Shipping street address */
	shippingAddress?: string;
	/** Shipping address line 2 */
	shippingAddress2?: string;
	/** Shipping city */
	shippingCity?: string;
	/** Shipping postal code */
	shippingPincode?: string;
	/** Shipping state */
	shippingState?: string;
	/** Shipping country */
	shippingCountry?: string;
	/** Shipping email address */
	shippingEmail?: string;
	/** Shipping phone number */
	shippingPhone?: string;
	/** Items being shipped */
	orderItems: OrderItem[];
	/** Payment method - COD (Cash on Delivery) or Prepaid */
	paymentMethod: "COD" | "Prepaid";
	/** Order subtotal in INR (max 2000 for COD) */
	subTotal: number;
	/** Package weight in kg */
	weight: number;
	/** Package length in cm */
	length?: number;
	/** Package breadth in cm */
	breadth?: number;
	/** Package height in cm */
	height?: number;
	/** Pickup location latitude (for hyperlocal) */
	pickupLatitude: number;
	/** Pickup location longitude (for hyperlocal) */
	pickupLongitude: number;
	/** Delivery location latitude (for hyperlocal) */
	deliveryLatitude: number;
	/** Delivery location longitude (for hyperlocal) */
	deliveryLongitude: number;
}

/**
 * Create a hyperlocal delivery order in Shiprocket.
 *
 * This creates an order with the specified pickup and delivery details.
 * After order creation, you must call {@link assignAWB} to assign a
 * courier and get the tracking number.
 *
 * @param payload - Complete order details including addresses and items
 * @throws {Error} If order creation fails
 * @returns Order ID and shipment ID for tracking
 *
 * @example
 * const order = await createOrder({
 *   orderId: "RET-123456",
 *   orderDate: "2026-01-02",
 *   pickupLocation: "DefaultOfficeAddressForRTO",
 *   billingCustomerName: "John",
 *   // ... other required fields
 *   paymentMethod: "COD",
 *   subTotal: 1000,
 *   weight: 0.5,
 *   pickupLatitude: 28.5,
 *   pickupLongitude: 77.0,
 *   deliveryLatitude: 28.4,
 *   deliveryLongitude: 77.1,
 * });
 */
export async function createOrder(
	payload: CreateOrderPayload
): Promise<CreateOrderResponse> {
	const token = await getValidToken();

	const requestBody = {
		order_id: payload.orderId,
		order_date: payload.orderDate,
		pickup_location: payload.pickupLocation,
		channel_id: payload.channelId || "",
		billing_customer_name: payload.billingCustomerName,
		billing_last_name: payload.billingLastName || "",
		billing_address: payload.billingAddress,
		billing_address_2: payload.billingAddress2 || "",
		billing_city: payload.billingCity,
		billing_pincode: payload.billingPincode,
		billing_state: payload.billingState,
		billing_country: payload.billingCountry,
		billing_email: payload.billingEmail,
		billing_phone: payload.billingPhone,
		shipping_is_billing: payload.shippingIsBilling,
		shipping_customer_name: payload.shippingCustomerName || "",
		shipping_last_name: payload.shippingLastName || "",
		shipping_address: payload.shippingAddress || "",
		shipping_address_2: payload.shippingAddress2 || "",
		shipping_city: payload.shippingCity || "",
		shipping_pincode: payload.shippingPincode || "",
		shipping_state: payload.shippingState || "",
		shipping_country: payload.shippingCountry || "",
		shipping_email: payload.shippingEmail || "",
		shipping_phone: payload.shippingPhone || "",
		order_items: payload.orderItems,
		payment_method: payload.paymentMethod,
		sub_total: payload.subTotal,
		weight: payload.weight,
		length: payload.length || 10,
		breadth: payload.breadth || 10,
		height: payload.height || 5,
		// Hyperlocal coordinates
		lat_from: payload.pickupLatitude,
		long_from: payload.pickupLongitude,
		lat_to: payload.deliveryLatitude,
		long_to: payload.deliveryLongitude,
		is_new_hyperlocal: 1,
	};

	const response = await fetch(
		`${SHIPROCKET_API_BASE}/orders/create/adhoc`,
		{
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Authorization: `Bearer ${token}`,
			},
			body: JSON.stringify(requestBody),
		}
	);

	if (!response.ok) {
		const errorText = await response.text();
		throw new Error(`Order creation failed: ${errorText}`);
	}

	const data = (await response.json()) as CreateOrderResponse;
	return data;
}

// ============================================
// ASSIGN AWB (Request Rider)
// ============================================

export interface AssignAWBResponse {
	/** Status of AWB assignment (1 = success) */
	awb_assign_status: number;
	/** Response details */
	response: {
		data: {
			/** Airway Bill number (tracking ID) */
			awb_code: string;
			/** Courier company ID */
			courier_company_id: number;
			/** Courier company name */
			courier_name: string;
			/** Order ID */
			order_id: number;
			/** Shipment ID */
			shipment_id: number;
		};
	};
}

/**
 * Assign AWB (Airway Bill) to a shipment and request rider pickup.
 *
 * For hyperlocal deliveries, this triggers the rider assignment process.
 * The AWB code returned is the tracking number that can be used to track
 * the shipment status via webhooks or the Shiprocket dashboard.
 *
 * @param shipmentId - The shipment ID from {@link createOrder} response
 * @throws {Error} If AWB assignment fails
 * @returns AWB code and courier details
 *
 * @example
 * const orderResult = await createOrder({...});
 * const awbResult = await assignAWB(String(orderResult.shipment_id));
 *
 * console.log("Tracking number:", awbResult.response.data.awb_code);
 */
export async function assignAWB(shipmentId: string): Promise<AssignAWBResponse> {
	const token = await getValidToken();

	const response = await fetch(
		`${SHIPROCKET_API_BASE}/courier/assign/awb`,
		{
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Authorization: `Bearer ${token}`,
			},
			body: JSON.stringify({
				shipment_id: shipmentId,
			}),
		}
	);

	if (!response.ok) {
		const errorText = await response.text();
		throw new Error(`AWB assignment failed: ${errorText}`);
	}

	const data = (await response.json()) as AssignAWBResponse;
	return data;
}

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Generate a unique order ID for Shiprocket
 */
export function generateShiprocketOrderId(returnId: string): string {
	const timestamp = Date.now();
	const shortReturnId = returnId.slice(0, 8);
	return `FI-${shortReturnId}-${timestamp}`;
}

/**
 * Format date for Shiprocket API (YYYY-MM-DD HH:MM)
 */
export function formatShiprocketDate(date: Date = new Date()): string {
	const year = date.getFullYear();
	const month = String(date.getMonth() + 1).padStart(2, "0");
	const day = String(date.getDate()).padStart(2, "0");
	const hours = String(date.getHours()).padStart(2, "0");
	const minutes = String(date.getMinutes()).padStart(2, "0");
	return `${year}-${month}-${day} ${hours}:${minutes}`;
}
