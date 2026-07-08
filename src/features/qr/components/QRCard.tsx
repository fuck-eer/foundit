"use client";
import React, { useState } from "react";
import DisplayQR from "./DisplayQR";
import { Pen, WidgetAdd } from "@solar-icons/react/ssr";
import Modal from "@/components/ui/Modal";
import QrForm from "./QrForm";

interface QRCardProps {
	qrString: string;
	qrName: string;
	isActive: boolean;
	id: string;
}

const QRCard = ({ id, qrString, qrName, isActive }: QRCardProps) => {
	const [openModal, setOpenModal] = useState(false);
	return (
		<div className='mainRadialGradient backdrop-blur-lg border border-primary-muted/20 rounded-lg p-4 pb-6 w-full'>
			<div className='flex items-center justify-between mb-6'>
				<h2 className='text-sm font-normal text-white'>{qrName}</h2>
				{
					<Modal
						isOpen={openModal}
						onOpenChange={setOpenModal}
						withoutFooter
						title={"Edit QR Code"}
						trigger={
							<button
								className='cursor-pointer text-primary hover:text-primary-300 transition-colors'
								aria-label='Edit QR Code'
							>
								<Pen size={16} weight='Bold' />
							</button>
						}
					>
						<QrForm
							onSuccess={() => setOpenModal(false)}
							qrInfo={{
								id,
								qrName,
								isActive,
								qrCode: qrString,
							}}
						/>
					</Modal>
				}
			</div>
			<DisplayQR QRstring={qrString} size={150} />
		</div>
	);
};

export const AddQRCard = () => {
	const [openModal, setOpenModal] = useState(false);
	return (
		<Modal
			isOpen={openModal}
			onOpenChange={setOpenModal}
			withoutFooter
			title={"Add QR Code"}
			trigger={
				<div className='border-dashed h-full border-2 border-muted hover:border-muted-foreground rounded-lg text-muted p-4 pb-6 w-full flex justify-center items-center flex-col gap-4 cursor-pointer transition-colors hover:bg-muted/10 hover:text-muted-foreground backdrop-blur-lg'>
					<WidgetAdd size={60} weight='Broken' />
					<h2>Add QR Code</h2>
				</div>
			}
		>
			<QrForm onSuccess={() => setOpenModal(false)} />
		</Modal>
	);
};

export default QRCard;
