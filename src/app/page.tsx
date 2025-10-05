import Logo from "@/components/ui/Logo";
import {
	SignedIn,
	SignedOut,
	SignUp,
	SignUpButton,
	UserButton,
} from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/services/clerk";
import SolarWrapper from "@/components/wrappers/SolarWrapper";

export default async function Home() {
	const { clerkUserId, userId, redirectToSignIn } = await getCurrentUser();
	return (
		<SolarWrapper>
			<div className='flex min-h-screen flex-col items-center justify-between p-24 text-destructive backRadialGradient'>
				<Logo />
				<SignedOut>
					<SignUpButton>
						<Button>Sign Up</Button>
					</SignUpButton>
				</SignedOut>
				<SignedIn>
					<UserButton />
					<p className='text-white'>DBID:{userId}</p>
					<p className='text-white'>ClerkId:{clerkUserId}</p>
				</SignedIn>
			</div>
		</SolarWrapper>
	);
}
