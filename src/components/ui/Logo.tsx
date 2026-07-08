import React from "react";
import { Box } from "@solar-icons/react/ssr";
import * as motion from "motion/react-client";
import { cn } from "@/lib/utils";
type Props = { className?: string };

const Logo = ({ className }: Props) => {
	return (
		<motion.div
			layoutId='logo'
			animate={{
				opacity: [0, 1],
				translateX: [-20, 0],
				filter: ["blur(4px)", "blur(0px)"],
				transition: { duration: 0.3, ease: "easeOut" },
			}}
			exit={{ opacity: 0, translateX: -70, filter: "blur(4px)" }}
			className={cn("flex items-center gap-2", className)}
		>
			<Box
				weight='Linear'
				size={32}
				strokeWidth={4}
				className='inline text-muted font-semibold '
			/>
			<motion.span
				animate={{
					opacity: [0, 1],
					translateY: [-20, 0],
					filter: ["blur(4px)", "blur(0px)"],
					transition: { duration: 0.3, ease: "easeOut", delay: 0.5 },
				}}
				className='ml-2 text-2xl text-muted font-medium '
			>
				foundIt
			</motion.span>
		</motion.div>
	);
};

export default Logo;
