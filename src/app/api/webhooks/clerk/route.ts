import { syncClerkUserMetadata } from "@/services/clerk";
import { env } from "@/data/env/server";
import { deleteUser, insertUser, updateUser } from "@/features/users/db/users";
import { WebhookEvent } from "@clerk/nextjs/server";
import { headers } from "next/headers";
import { Webhook } from "svix";

export async function POST(req: Request) {
	const headerPayload = await headers();
	const svixId = headerPayload.get("svix-id");
	const svixTimestamp = headerPayload.get("svix-timestamp");
	const svixSignature = headerPayload.get("svix-signature");

	if (!svixId || !svixSignature || !svixTimestamp) {
		return new Response("Error occurred no svix header", {
			status: 400,
		});
	}

	const payload = await req.json();
	const body = JSON.stringify(payload);
	const wh = new Webhook(env.CLERK_WEBHOOK_SECRET);
	let event: WebhookEvent;

	try {
		event = wh.verify(body, {
			"svix-id": svixId,
			"svix-timestamp": svixTimestamp,
			"svix-signature": svixSignature,
		}) as WebhookEvent;
	} catch (err) {
		console.error("Error verifying webhook:", err);
		return new Response("Error Occured", {
			status: 400,
		});
	}
	switch (event.type) {
		case "user.created":
		case "user.updated": {
			const email = event.data.email_addresses.find(
				(e) => e.id === event.data.primary_email_address_id
			)?.email_address;
			const name = `${event.data.first_name} ${event.data.last_name}`.trim();

			if (!email)
				return new Response("No Email present!", {
					status: 400,
				});
			if (name === "")
				new Response("No name present!", {
					status: 400,
				});
			if (event.type === "user.created") {
				const user = await insertUser({
					clerkUserId: event.data.id,
					email,
					username: name,
					imageUrl: event.data.image_url,
					phoneNo: event.data.phone_numbers[0]?.phone_number || "",
				});
				await syncClerkUserMetadata({
					clerkUserId: user.clerkUserId,
					id: user.id,
				});
			} else {
				await updateUser(
					{ clerkUserId: event.data.id },
					{
						email,
						username: name,
						imageUrl: event.data.image_url,
					}
				);
			}
			break;
		}
		case "user.deleted": {
			if (!event.data.id) return;
			await deleteUser({ clerkUserId: event.data.id });
			break;
		}
		default:
	}

	return new Response("", { status: 200 });
}
