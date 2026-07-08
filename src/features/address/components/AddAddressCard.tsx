import { Buildings2 } from "@solar-icons/react/ssr";
import React from "react";

const AddAddressCard = ({ onClick }: { onClick: () => void }) => {
	return (
		<div
			onClick={onClick}
			className='border-dashed h-full border-2 border-muted hover:border-muted-foreground rounded-lg text-muted p-4 pb-6 w-full flex justify-center items-center flex-col gap-4 cursor-pointer transition-colors hover:bg-muted/10 hover:text-muted-foreground backdrop-blur-lg'
		>
			<Buildings2 size={60} weight='Broken' />
			<h2>Add new Address</h2>
		</div>
	);
};

export default AddAddressCard;
