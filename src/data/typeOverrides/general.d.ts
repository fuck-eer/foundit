type Base = {
	params: Promise<{
		userId: string;
		tokenId: string;
	}>;
	searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export type GenericPageProps<T extends object = undefined> = T extends undefined
	? Base
	: Base & T;
