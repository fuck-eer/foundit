export type TagType =
	| "users"
	| "returns"
	| "qrs"
	| "addresses"
	| "tokens"
	| "chatSessions"
	| "messages"
	| "billings";

export const getGlobalTag = (tag: TagType) => `global:${tag}` as const;

export const getIdTag = (tag: TagType, id: string) =>
	`id:${id}-${tag}` as const;

export const getUserTag = (tag: TagType, userId: string) =>
	`user:${userId}-${tag}` as const;

export const getOwnerTag = (tag: TagType, ownerId: string) =>
	`owner:${ownerId}-${tag}` as const;

export const getFounderTag = (tag: TagType, founderId: string) =>
	`founder:${founderId}-${tag}` as const;

export const getOwnerFounderTag = (
	tag: TagType,
	ownerId: string,
	founderId: string,
) => `owner:${ownerId}-founder:${founderId}-${tag}` as const;
