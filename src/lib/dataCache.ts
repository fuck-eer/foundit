export type TagType = "users" | "returns" | "qrs" | "addresses";

export const getGlobalTag = (tag: TagType) => `global:${tag}` as const;

export const getIdTag = (tag: TagType, id: string) =>
	`id:${id}-${tag}` as const;

export const getUserTag = (tag: TagType, userId: string) =>
	`user:${userId}-${tag}` as const;
