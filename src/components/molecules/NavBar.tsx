"use client";
import { cn } from "@/lib/utils";
import { SignedIn, UserButton, useUser } from "@clerk/nextjs";
import { Box } from "@solar-icons/react/ssr";
import Link from "next/link";
import * as motion from "motion/react-client";
import { useScroll } from "motion/react";
import { usePathname } from "next/navigation";
import React, { useEffect, useState } from "react";
import Logo from "../ui/Logo";

const showIconInsteadOfNavbar = (pathname: string) => {
	const paths = ["/signin", "/signup", "/found/token"];
	if (pathname === "/") return true;
	for (const path of paths) {
		if (pathname.startsWith(path)) {
			return true;
		}
	}
	return false;
};

const NavBar = () => {
	const { isSignedIn } = useUser();
	const pathname = usePathname();
	console.log({ pathname });
	const [isVisible, setIsVisible] = useState(true);
	const { scrollY } = useScroll();

	useEffect(() => {
		return scrollY.on("change", (latest) => {
			// Hide the element when the user scrolls 200px or more.
			if (latest > 200) {
				setIsVisible(false);
			} else {
				setIsVisible(true);
			}
		});
	}, [scrollY]);

	return showIconInsteadOfNavbar(pathname) && isVisible ? (
		<Logo className='fixed top-[3rem] left-[50%] translate-x-[-50%]' />
	) : (
		<motion.div
			initial={{ opacity: 0, rotateY: -90, filter: "blur(4px)" }}
			animate={{
				opacity: 1,
				rotateY: 0,
				filter: "blur(0px)",
				transition: { duration: 0.5, ease: "easeInOut" },
			}}
			className={cn(
				"fixed top-[2.25rem] z-50 backdrop-blur-lg left-[50%] translate-x-[-50%] flex justify-between items-center px-6 py-3 rounded-lg border border-primary/10 mainRadialGradient min-w-[90%] lg:min-w-[80%] 2xl:min-w-[86rem] max-w-[86rem]"
			)}
		>
			<Link href={"/"}>
				<motion.div
					layoutId='logo'
					initial={{
						opacity: 0,
						rotateZ: -90,
						// rotateY: -90,
						filter: "blur(4px)",
					}}
					animate={{
						opacity: 1,
						rotateZ: 0,

						filter: "blur(0px)",
						transition: { duration: 0.3 },
					}}
					className='flex justify-start items-center gap-1'
				>
					<Box
						weight='Linear'
						size={24}
						strokeWidth={4}
						className='inline text-primary font-semibold '
					/>
					<motion.span
						initial={{ opacity: 0, translateX: 100, filter: "blur(4px)" }}
						animate={{
							opacity: 1,
							filter: "blur(0px)",
							translateX: 0,
							transition: { delay: 0.5 },
						}}
						className='ml-2 text-lg text-primary font-normal '
					>
						foundIt
					</motion.span>
				</motion.div>
			</Link>
			<div className='flex justify-start items-center gap-4 text-sm text-muted-foreground'>
				<Link
					href={"/support"}
					className={cn(pathname === "/support" && "font-white text-semibold")}
				>
					Support
				</Link>
				<Link
					href={isSignedIn ? "/dashboard" : "/signin"}
					className={cn(
						pathname === (isSignedIn ? "/dashboard" : "/signin") &&
							"text-white font-semibold"
					)}
				>
					{isSignedIn ? "Dashboard" : "Sign Up"}
				</Link>

				<SignedIn>
					<div className='flex justify-center items-center rounded-full shadow-[0_0_0_3px_#151515,0_0_0_5px_#fe7d5b]'>
						<UserButton />
					</div>
				</SignedIn>
			</div>
		</motion.div>
	);
};

export default NavBar;
