import React from "react";
import { OrderDetailsType } from "../schemas/chatSession";
import { Home, List, Map, WatchRound } from "@solar-icons/react/ssr";

export const getAddressAsString = (address: OrderDetailsType["address"]) => {
	if (!address) return "";
	return `${address.addressLine1}, ${address.addressLine2 ? address.addressLine2 + ", " : ""}${address.city}, ${address.state} ${address.postalCode}`;
};

const OrderDetails = ({ orderDetails }: { orderDetails: OrderDetailsType }) => {
	return (
		<div className='flex flex-col gap-4 p-4'>
			<h6 className='text-muted-foreground font-bold'>Return Info</h6>

			<OrderDetail
				heading='Return ID'
				value={orderDetails.id ?? "--"}
				icon={<List className='text-primary' weight='Bold' size={20} />}
			/>
			<OrderDetail
				heading='Return Status'
				value={
					orderDetails.returnStatus
						? orderDetails.returnStatus.replaceAll("_", " ").toUpperCase()
						: "--"
				}
				icon={<WatchRound className='text-primary' weight='Bold' size={20} />}
			/>
			<OrderDetail
				heading={
					orderDetails.userIs === "owner"
						? "Drop-off Address"
						: "Pick-up Address"
				}
				value={
					orderDetails.address
						? getAddressAsString(orderDetails.address)
						: "Yet to be collected"
				}
				icon={
					orderDetails.userIs === "owner" ? (
						<Home className='text-primary' weight='Bold' size={20} />
					) : (
						<Map className='text-primary' weight='Bold' size={20} />
					)
				}
			/>
		</div>
	);
};

const OrderDetail = (props: {
	heading: string;
	icon?: React.ReactNode;
	value: string;
}) => {
	return (
		<div className='flex justify-start gap-4 w-full'>
			{props.icon && (
				<div className='flex flex-col justify-start py-0.5'>{props.icon}</div>
			)}
			<div className='grow flex flex-col justify-start gap-2 text-sm'>
				<h6 className=' font-semibold text-primary'>{props.heading}</h6>
				<p className='text-sm'>{props.value}</p>
			</div>
		</div>
	);
};

export default OrderDetails;
