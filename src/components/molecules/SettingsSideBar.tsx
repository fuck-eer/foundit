"use client";

import {
	Box,
	HeadphonesRound,
	Home2,
	WalletMoney,
} from "@solar-icons/react/ssr";
import Link from "next/link";
import React from "react";

const SettingsSideBar = () => {
	return (
		<div className='flex flex-col px-3 py-2 justify-between items-stretch gap-4 w-40'>
			<div className='flex flex-col gap-5 text-xs '>
				<Link
					className='flex gap-5 justify-start items-center'
					href={"/dashboard/qr"}
				>
					<Box size={16} className='font-semibold' />
					Qr
				</Link>
				<Link
					className='flex gap-5 justify-start items-center'
					href={"/dashboard/address"}
				>
					<Home2 size={16} className='font-semibold' />
					Addresses
				</Link>
				<Link
					className='flex gap-5 justify-start items-center'
					href={"/dashboard/payments"}
				>
					<WalletMoney size={16} className='font-semibold' /> Payments
				</Link>
			</div>

			<Link
				className='flex gap-5 justify-start items-center text-xs text-muted-foreground'
				href={"/dashboard/support"}
			>
				<HeadphonesRound size={16} className='font-semibold' /> Support
			</Link>
		</div>
	);
};

export default SettingsSideBar;
