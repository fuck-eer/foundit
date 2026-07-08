"use client";
import React from "react";
import { useForm } from "react-hook-form";
import { QrSchema } from "../schemas/qr";
import z from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
	Form,
	FormControl,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import RequiredLabelIcon from "@/components/atoms/RequiredLabelIcon";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { DialogClose } from "@/components/ui/dialog";
import { v4 as uuidv4 } from "uuid";
import { addQrCode, editQrCode } from "../actions/qr";
import { toast } from "sonner";
import { updateQr } from "../db/qr";

const QrForm = ({
	qrInfo,
	onSuccess,
}: {
	onSuccess?: () => void;
	qrInfo?: {
		id: string;
		qrCode: string;
		qrName: string;
		isActive: boolean | null;
	};
}) => {
	const form = useForm<z.infer<typeof QrSchema>>({
		resolver: zodResolver(QrSchema),
		defaultValues: qrInfo ?? {
			qrName: "",
			isActive: true,
		},
	});

	async function onSubmit(data: z.infer<typeof QrSchema>) {
		if (qrInfo) {
			const updatedQr = await editQrCode(qrInfo.id, data);
			if (updatedQr && !("error" in updatedQr)) {
				toast.success(`QR Code: ${updatedQr.qrName} updated successfully`);
				onSuccess?.();
			} else {
				toast.error(updatedQr.message || "Failed to update QR Code");
			}
		} else {
			const qrCode = uuidv4();
			const addedQr = await addQrCode(data, qrCode);
			if (addedQr && !("error" in addedQr)) {
				toast.success(`QR Code: ${addedQr.qrName} added successfully`);
				form.reset();
				onSuccess?.();
			} else {
				toast.error(addedQr.message || "Failed to add QR Code");
			}
		}
	}

	return (
		<Form {...form}>
			<form
				onSubmit={form.handleSubmit(onSubmit)}
				className='flex flex-col gap-5'
			>
				<div className='flex gap-8'>
					<FormField
						control={form.control}
						name='qrName'
						render={({ field }) => (
							<FormItem className='grow'>
								<FormLabel>
									<RequiredLabelIcon />
									Name
								</FormLabel>
								<FormControl>
									<Input {...field} />
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>
					<FormField
						control={form.control}
						name='isActive'
						render={({ field }) => (
							<FormItem>
								<FormLabel>Active?</FormLabel>
								<FormControl>
									<Switch
										checked={field.value ?? false}
										onCheckedChange={field.onChange}
									/>
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>
				</div>
				<div className='self-end flex gap-4'>
					<DialogClose asChild>
						<Button variant='outline' type='button'>
							Cancel
						</Button>
					</DialogClose>
					<Button disabled={form.formState.isSubmitting} type='submit'>
						Save
					</Button>
				</div>
			</form>
		</Form>
	);
};

export default QrForm;
