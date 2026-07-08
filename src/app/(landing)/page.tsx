import PageLayout from "@/components/atoms/PageLayout";
import { getCurrentUser } from "@/services/clerk";
import { redirect } from "next/navigation";

export default async function Home() {
	const { userId } = await getCurrentUser();

	if (userId) {
		redirect("/chats");
	}

	return (
		<PageLayout className='h-[300vh] text-foreground-muted'>
			Lorem ipsum dolor sit amet consectetur adipisicing elit. Quisquam, quod.
		</PageLayout>
	);
}
