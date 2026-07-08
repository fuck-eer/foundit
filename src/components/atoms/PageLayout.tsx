import { cn } from "@/lib/utils";
import React from "react";

const PageLayout = ({
	children,

	className,
}: {
	children: React.ReactNode;
	className?: string;
}) => {
	return (
		<div
			className={cn(
				"min-w-[90%] lg:min-w-[80%] 2xl:min-w-[86rem] max-w-[86rem] min-h-full flex flex-col",
				"",
				className
			)}
		>
			{children}
		</div>
	);
};

export default PageLayout;
