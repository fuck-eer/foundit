import { getCurrentUser } from "@/services/clerk";
import { getUserAddresses } from "@/features/address/db/addresses";
import { AddressList } from "@/features/address/components/AddressList";
import SettingsPane from "@/components/molecules/SettingsPane";

export default async function AddressPage() {
	const { userId, redirectToSignIn } = await getCurrentUser();
	if (userId == null) return redirectToSignIn();

	const addresses = await getUserAddresses(userId);

	return (
		<SettingsPane
			header={"Manage Addresses"}
			unsafe_className={{
				content:
					"grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-3 gap-4",
			}}
		>
			<AddressList addresses={addresses} />
		</SettingsPane>
	);
}
