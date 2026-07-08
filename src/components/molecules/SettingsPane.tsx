"use client";
import { cn } from "@/lib/utils";
import React from "react";

const SettingsPane = ({
	children,
	header,
	unsafe_className,
}: {
	children: React.ReactNode;
	header?: React.ReactNode;
	unsafe_className?: {
		section?: string;
		header?: string;
		content?: string;
	};
}) => {
	return (
		<section
			className={cn(
				`grow p-6 rounded-lg sectionRadialGradient backdrop-blur-md border border-white/10 shadow-xl flex flex-col gap-6`,
				unsafe_className?.section
			)}
		>
			{header && (
				<div className={cn(`text-lg font-medium`, unsafe_className?.header)}>
					{header}
				</div>
			)}
			<div className={cn("", unsafe_className?.content)}>{children}</div>
		</section>
	);
};

export default SettingsPane;
