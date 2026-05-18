import { existsSync } from "node:fs";
import { platform } from "node:os";
import { resolve } from "node:path";
import dotenv from "dotenv";
import { z } from "zod";

const envPath =
	process.env.DEPLOY_ENV_FILE ??
	(existsSync(resolve(process.cwd(), ".env.production"))
		? ".env.production"
		: ".env.local");

export const PLACEHOLDER_PATTERN =
	/^(your_|replace_|example_|changeme|change_me|todo|test|secret)/i;

export function isPlaceholderValue(value: string): boolean {
	return PLACEHOLDER_PATTERN.test(value);
}

const deployEnvSchema = z.object({
	NODE_ENV: z.enum(["production"]).optional(),
	NEXT_PUBLIC_SITE_URL: z.url(),
	NEXT_PUBLIC_MARBLE_API_URL: z.url(),
	DATABASE_URL: z
		.string()
		.refine(
			(url) =>
				url.startsWith("postgres://") || url.startsWith("postgresql://"),
			"DATABASE_URL must be a postgres:// or postgresql:// URL",
		),
	BETTER_AUTH_SECRET: z
		.string()
		.min(32, "BETTER_AUTH_SECRET must be at least 32 characters")
		.refine(
			(value) => !isPlaceholderValue(value),
			"BETTER_AUTH_SECRET must not be a placeholder",
		),
	UPSTASH_REDIS_REST_URL: z.url(),
	UPSTASH_REDIS_REST_TOKEN: z
		.string()
		.min(16, "UPSTASH_REDIS_REST_TOKEN looks too short")
		.refine(
			(value) => !isPlaceholderValue(value),
			"UPSTASH_REDIS_REST_TOKEN must not be a placeholder",
		),
	MARBLE_WORKSPACE_KEY: z
		.string()
		.min(8)
		.refine(
			(value) => !isPlaceholderValue(value),
			"MARBLE_WORKSPACE_KEY must not be a placeholder",
		),
	FREESOUND_CLIENT_ID: z
		.string()
		.min(8)
		.refine(
			(value) => !isPlaceholderValue(value),
			"FREESOUND_CLIENT_ID must not be a placeholder",
		),
	FREESOUND_API_KEY: z
		.string()
		.min(16, "FREESOUND_API_KEY looks too short")
		.refine(
			(value) => !isPlaceholderValue(value),
			"FREESOUND_API_KEY must not be a placeholder",
		),
	NEXT_PUBLIC_ENABLE_SOURCE_MAPS: z.enum(["true", "false"]).optional(),
	ALLOW_SOURCE_MAPS_IN_PROD: z.enum(["true", "false"]).optional(),
});

function isLocalUrl(value: string): boolean {
	try {
		const { hostname } = new URL(value);
		return hostname === "localhost" || hostname === "127.0.0.1";
	} catch {
		return false;
	}
}

export function collectDeployEnvIssues({
	env,
	targetPlatform = platform(),
}: {
	env: NodeJS.ProcessEnv;
	targetPlatform?: NodeJS.Platform;
}): { blockers: string[]; warnings: string[] } {
	const result = deployEnvSchema.safeParse(env);
	const blockers: string[] = [];
	const warnings: string[] = [];

	if (!result.success) {
		for (const issue of result.error.issues) {
			blockers.push(`${issue.path.join(".")}: ${issue.message}`);
		}
	} else {
		if (isLocalUrl(result.data.NEXT_PUBLIC_SITE_URL)) {
			blockers.push("NEXT_PUBLIC_SITE_URL must be the public production URL");
		}

		if (isLocalUrl(result.data.UPSTASH_REDIS_REST_URL)) {
			blockers.push("UPSTASH_REDIS_REST_URL must not point to localhost");
		}

		if (
			result.data.NEXT_PUBLIC_ENABLE_SOURCE_MAPS === "true" &&
			result.data.ALLOW_SOURCE_MAPS_IN_PROD !== "true"
		) {
			blockers.push(
				"Production browser source maps require ALLOW_SOURCE_MAPS_IN_PROD=true",
			);
		}
	}

	if (targetPlatform === "win32") {
		warnings.push(
			"OpenNext Cloudflare warns on native Windows; use WSL/Linux for deploy and preview bundles",
		);
	}

	return { blockers, warnings };
}

function run(): void {
	dotenv.config({ path: envPath });
	const { blockers, warnings } = collectDeployEnvIssues({ env: process.env });

	console.log(`Checked deploy env from ${envPath}`);

	if (warnings.length > 0) {
		console.log("\nWarnings:");
		for (const warning of warnings) {
			console.log(`- ${warning}`);
		}
	}

	if (blockers.length > 0) {
		console.error("\nDeploy blockers:");
		for (const blocker of blockers) {
			console.error(`- ${blocker}`);
		}
		process.exit(1);
	}

	console.log("Deploy environment checks passed.");
}

if (import.meta.main) {
	run();
}
