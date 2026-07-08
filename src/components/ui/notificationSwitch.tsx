"use client";

import * as React from "react";
import * as SwitchPrimitive from "@radix-ui/react-switch";

import { cn } from "@/lib/utils";
import { Magnifer, MoonSleep } from "@solar-icons/react/ssr";

function NotificationSwitch({
	mainSwitch = false,
	className,
	...props
}: React.ComponentProps<typeof SwitchPrimitive.Root> & {
	mainSwitch?: boolean;
}) {
	return (
		<SwitchPrimitive.Root
			data-slot='switch'
			className={cn(
				"peer group relative data-[state=checked]:bg-primary-500/70 data-[state=unchecked]:bg-muted focus-visible:border-ring focus-visible:ring-ring/50 dark:data-[state=unchecked]:bg-input/80 inline-flex w-14 shrink-0 items-center rounded-full border border-transparent data-[state=checked]:border-primary data-[state=unchecked]:border-transparent shadow-xs transition-all outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50",

				className
			)}
			{...props}
		>
			{mainSwitch && (
				<>
					<div className='absolute w-8 h-8 gradientBorder signalPulseBorder1 rounded-full right-0 translate-x-[30%] group-data-[state=unchecked]:hidden animate-pulse'></div>
					<div className='absolute w-10 h-10 gradientBorder signalPulseBorder2 rounded-full right-0 translate-x-[40%] group-data-[state=unchecked]:hidden animate-pulse delay-200'></div>
					<div className='absolute w-12 h-12 gradientBorder signalPulseBorder3 rounded-full right-0 translate-x-[50%] group-data-[state=unchecked]:hidden animate-pulse delay-500'></div>
				</>
			)}
			<SwitchPrimitive.Thumb
				data-slot='switch-thumb'
				className={cn(
					"data-[state=unchecked]:bg-muted-foreground data-[state=checked]:bg-primary pointer-events-none size-7 rounded-full ring-0 transition-transform data-[state=checked]:translate-x-[calc(100%-2px)] data-[state=unchecked]:translate-x-0 flex justify-center items-center group data-[state=checked]:shadow-[inset_-2px_0px_4px_rgba(255,255,255,0.2)] data-[state=unchecked]:shadow-[inset_2px_1px_4px_rgba(255,255,255,0.2)]"
				)}
			>
				<Magnifer
					weight='Linear'
					size={14}
					strokeWidth={4}
					className='text-black font-bold group-data-[state=unchecked]:scale-0 group-data-[state=unchecked]:hidden transition rotate-90'
				/>
				<MoonSleep
					weight='Linear'
					size={14}
					strokeWidth={4}
					className='text-black font-bold group-data-[state=checked]:scale-0 group-data-[state=checked]:hidden transition rotate-90'
				/>
			</SwitchPrimitive.Thumb>
		</SwitchPrimitive.Root>
	);
}

export { NotificationSwitch };
