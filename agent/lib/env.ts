import { z } from "zod";

const repoList = z
	.string({ error: "must be a comma-separated list of owner/name repos" })
	.refine(
		(value) =>
			value
				.split(",")
				.map((repo) => repo.trim())
				.filter(Boolean)
				.every((repo) => /^[^/\s]+\/[^/\s]+$/.test(repo)),
		{ error: "expects comma-separated owner/name entries" },
	)
	.optional()
	.transform((value): string[] | undefined => {
		const repos = (value ?? "")
			.split(",")
			.map((repo) => repo.trim().toLowerCase())
			.filter(Boolean);

		return repos.length > 0 ? repos : undefined;
	});

const schema = z.object({
	DISCORD_OWNER_ID: z
		.string({
			error: "is required: the numeric Discord user id of the owner",
		})
		.trim()
		.regex(/^\d{17,20}$/, {
			error:
				"must be the numeric Discord user id (Developer Mode > Copy User ID), not a username",
		}),
	DISCORD_CONNECTOR: z
		.string({ error: "is required: the Vercel Connect Discord connector UID" })
		.trim()
		.min(1, { error: "must not be empty" }),
	GITHUB_CONNECTOR: z
		.string({ error: "is required: the Vercel Connect GitHub connector UID" })
		.trim()
		.min(1, { error: "must not be empty" }),
	GITHUB_REPOS: repoList,
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
	const keys = [
		...new Set(parsed.error.issues.map((issue) => issue.path.join("."))),
	];

	console.error(`Invalid environment: ${keys.join(", ")}`);

	throw new Error(
		`Invalid environment: cloudsmith cannot start.\n${z.prettifyError(parsed.error)}\nSee .env.example.`,
	);
}

export const ENV = parsed.data;
