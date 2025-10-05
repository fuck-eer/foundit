"use client";

import { SolarProvider } from "@solar-icons/react";
import React from "react";

const SolarWrapper = ({ children }: { children: React.ReactNode }) => {
	return (
		<SolarProvider value={{ size: "32", color: "white", weight: "Linear" }}>
			{children}
		</SolarProvider>
	);
};

export default SolarWrapper;
