"use client";
import React from "react";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogOverlay,
	DialogTitle,
	DialogTrigger,
} from "./dialog";
import { Button } from "./button";
import { cn } from "@/lib/utils";

const Modal = ({
	trigger,
	title,
	subTitle,
	actionButton,
	withoutCloseButton = false,
	withoutFooter = false,
	children,
	isOpen,
	onOpenChange,
	classes,
	removeX = false,
}: {
	isOpen?: boolean;
	onOpenChange?: (open: boolean) => void;
	trigger?: React.ReactNode;
	title?: React.ReactNode;
	subTitle?: React.ReactNode;
	actionButton?: React.ReactNode;
	children: React.ReactNode;
	withoutCloseButton?: boolean;
	withoutFooter?: boolean;
	removeX?: boolean;
	classes?: {
		_dialogContent?: string;
		_dialogHeader?: string;
		_dialogFooter?: string;
		_dialogTitle?: string;
		_dialogDescription?: string;
		_dialogClose?: string;
	};
}) => {
	return (
		<Dialog modal open={isOpen} onOpenChange={onOpenChange}>
			{!!trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
			<DialogContent
				showCloseButton={!removeX}
				className={cn("border-1 border-muted/50", classes?._dialogContent)}
			>
				<DialogHeader
					hidden={!title && !subTitle}
					className={classes?._dialogHeader}
				>
					<DialogTitle hidden={!title} className={classes?._dialogTitle}>
						{title}
					</DialogTitle>

					{!!subTitle && (
						<DialogDescription className={classes?._dialogDescription}>
							{subTitle}
						</DialogDescription>
					)}
				</DialogHeader>
				{children}
				{!withoutFooter && (
					<DialogFooter className={classes?._dialogFooter}>
						{!withoutCloseButton && (
							<DialogClose asChild>
								<Button variant='outline' className={classes?._dialogClose}>
									Cancel
								</Button>
							</DialogClose>
						)}
						{actionButton}
					</DialogFooter>
				)}
			</DialogContent>
		</Dialog>
	);
};

export default Modal;
