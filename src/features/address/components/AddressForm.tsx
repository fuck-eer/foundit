"use client";

import { useForm } from "react-hook-form";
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
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { z } from "zod";
import { ADDRESS_LABEL_PRESETS, AddressLabelPreset } from "../types/address";
import { useImperativeHandle, forwardRef } from "react";
import { Buildings3, Home, Map } from "@solar-icons/react/ssr";

// Form-specific schema
const formSchema = z.object({
	label: z.string().min(1, "Label is required").max(50, "Label is too long"),
	addressLine1: z
		.string()
		.min(1, "Address line 1 is required")
		.max(200, "Address is too long"),
	addressLine2: z.string().max(200).optional(),
	city: z.string().min(1, "City is required").max(100),
	state: z.string().min(1, "State is required").max(100),
	postalCode: z.string().min(1, "Postal code is required").max(20),
	country: z.string().min(1, "Country is required").max(100),
	latitude: z.number().optional(),
	longitude: z.number().optional(),
	formattedAddress: z.string().optional(),
	placeId: z.string().optional(),
	isDefault: z.boolean(),
});

export type AddressFormValues = z.infer<typeof formSchema>;

export interface AddressFormRef {
	submit: () => void;
	getValues: () => AddressFormValues;
	setValue: (name: keyof AddressFormValues, value: unknown) => void;
	reset: (values?: Partial<AddressFormValues>) => void;
}

interface AddressFormProps {
	onSubmit: (data: AddressFormValues) => Promise<void>;
	defaultValues?: Partial<AddressFormValues>;
	isSubmitting?: boolean;
}

const AddressLabelIcon = ({ preset }: { preset: AddressLabelPreset }) => {
	switch (preset) {
		case "Home":
			return <Home />;
		case "Work":
			return <Buildings3 />;
		default:
			return <Map />;
	}
};

export const AddressForm = forwardRef<AddressFormRef, AddressFormProps>(
	function AddressForm({ onSubmit, defaultValues, isSubmitting }, ref) {
		const form = useForm<z.infer<typeof formSchema>>({
			resolver: zodResolver(formSchema),
			defaultValues: {
				label: defaultValues?.label ?? "Other",
				addressLine1: defaultValues?.addressLine1 ?? "",
				addressLine2: defaultValues?.addressLine2 ?? "",
				city: defaultValues?.city ?? "",
				state: defaultValues?.state ?? "",
				postalCode: defaultValues?.postalCode ?? "",
				country: defaultValues?.country ?? "",
				latitude: defaultValues?.latitude,
				longitude: defaultValues?.longitude,
				formattedAddress: defaultValues?.formattedAddress ?? "",
				placeId: defaultValues?.placeId ?? "",
				isDefault: defaultValues?.isDefault ?? false,
			},
		});

		// Expose form methods to parent via ref
		useImperativeHandle(ref, () => ({
			submit: () => form.handleSubmit(onSubmit)(),
			getValues: () => form.getValues(),
			setValue: (name, value) =>
				form.setValue(name, value as string | number | boolean | undefined, {
					shouldDirty: true,
				}),
			reset: (values) => {
				if (values) {
					Object.entries(values).forEach(([key, value]) => {
						form.setValue(
							key as keyof AddressFormValues,
							value as string | number | boolean | undefined
						);
					});
				} else {
					form.reset();
				}
			},
		}));

		return (
			<Form {...form}>
				<form
					onSubmit={form.handleSubmit(onSubmit)}
					className='space-y-4 mb-2'
					id='address-form'
				>
					{/* Label Selection */}
					<div className='flex flex-row justify-between gap-1 items-end'>
						<FormField
							control={form.control}
							name='label'
							render={({ field }) => (
								<FormItem>
									<FormLabel className='text-xs text-ring'>Label</FormLabel>
									<div className='flex flex-wrap gap-2 mb-2'>
										{ADDRESS_LABEL_PRESETS.map((preset) => (
											<Button
												key={preset}
												type='button'
												variant={
													field.value === preset
														? "primaryMuted"
														: "outlineMuted"
												}
												size='sm'
												onClick={() => field.onChange(preset)}
											>
												<AddressLabelIcon preset={preset} />
												{preset}
											</Button>
										))}
									</div>
									<FormMessage />
								</FormItem>
							)}
						/>

						{/* Set as Default */}
						<FormField
							control={form.control}
							name='isDefault'
							render={({ field }) => (
								<FormItem className='flex items-center justify-between p-4'>
									<div className='space-y-0.5'>
										<FormLabel className='text-xs text-ring'>
											Default?
										</FormLabel>
									</div>
									<FormControl>
										<Switch
											checked={field.value}
											onCheckedChange={field.onChange}
											disabled={isSubmitting}
										/>
									</FormControl>
								</FormItem>
							)}
						/>
					</div>

					{/* Address Line 1 */}
					<FormField
						control={form.control}
						name='addressLine1'
						render={({ field }) => (
							<FormItem>
								<FormLabel className='text-xs text-ring'>
									Address Line 1
								</FormLabel>
								<FormControl>
									<Input placeholder='Street address, P.O. box' {...field} />
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>

					{/* Address Line 2 */}
					<FormField
						control={form.control}
						name='addressLine2'
						render={({ field }) => (
							<FormItem>
								<FormLabel className='text-xs text-ring'>
									Address Line 2 (Optional)
								</FormLabel>
								<FormControl>
									<Input
										placeholder='Apartment, suite, unit, building, floor'
										{...field}
										value={field.value ?? ""}
									/>
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>

					{/* City and State */}
					<div className='grid grid-cols-2 gap-4'>
						<FormField
							control={form.control}
							name='city'
							render={({ field }) => (
								<FormItem>
									<FormLabel className='text-xs text-ring'>City</FormLabel>
									<FormControl>
										<Input {...field} />
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>

						<FormField
							control={form.control}
							name='state'
							render={({ field }) => (
								<FormItem>
									<FormLabel className='text-xs text-ring'>State</FormLabel>
									<FormControl>
										<Input {...field} />
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>
					</div>

					{/* Postal Code and Country */}
					<div className='grid grid-cols-2 gap-4'>
						<FormField
							control={form.control}
							name='postalCode'
							render={({ field }) => (
								<FormItem>
									<FormLabel className={"text-xs text-ring"}>
										Postal Code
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
							name='country'
							render={({ field }) => (
								<FormItem>
									<FormLabel className='text-xs text-ring'>Country</FormLabel>
									<FormControl>
										<Input {...field} />
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>
					</div>
				</form>
			</Form>
		);
	}
);
