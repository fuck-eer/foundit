import SettingsSideBar from "@/components/molecules/SettingsSideBar";
import React from "react";

const layout = ({ children }: { children: React.ReactNode }) => {
	return (
		<main className='grow min-w-[90%] lg:min-w-[80%] 2xl:min-w-[86rem] max-w-[86rem] flex flex-row gap-4 items-stretch justify-start'>
			<SettingsSideBar />
			{children}
		</main>
	);
};

export default layout;
