import { describe, expect, test } from "bun:test";
import {
	collectDeployEnvIssues,
	isPlaceholderValue,
} from "./check-deploy-env";

const validEnv = {
	NEXT_PUBLIC_SITE_URL: "https://opencut.example.com",
	NEXT_PUBLIC_MARBLE_API_URL: "https://marble.example.com",
	DATABASE_URL: "postgres://user:pass@db.example.com:5432/opencut",
	BETTER_AUTH_SECRET: "a".repeat(32),
	UPSTASH_REDIS_REST_URL: "https://upstash.example.com",
	UPSTASH_REDIS_REST_TOKEN: "redis-token-value",
	MARBLE_WORKSPACE_KEY: "workspace-key",
	FREESOUND_CLIENT_ID: "freesound-client",
	FREESOUND_API_KEY: "freesound-api-key-value",
} satisfies NodeJS.ProcessEnv;

describe("deploy env checks", () => {
	test("rejects placeholder-like secret prefixes", () => {
		expect(isPlaceholderValue("secretvalue")).toBe(true);
		expect(isPlaceholderValue("secret_key")).toBe(true);
		expect(isPlaceholderValue("production-secret-value")).toBe(false);
	});

	test("blocks production browser source maps unless explicitly allowed", () => {
		const blocked = collectDeployEnvIssues({
			env: {
				...validEnv,
				NEXT_PUBLIC_ENABLE_SOURCE_MAPS: "true",
			},
			targetPlatform: "linux",
		});
		expect(blocked.blockers).toContain(
			"Production browser source maps require ALLOW_SOURCE_MAPS_IN_PROD=true",
		);

		const allowed = collectDeployEnvIssues({
			env: {
				...validEnv,
				NEXT_PUBLIC_ENABLE_SOURCE_MAPS: "true",
				ALLOW_SOURCE_MAPS_IN_PROD: "true",
			},
			targetPlatform: "linux",
		});
		expect(allowed.blockers).not.toContain(
			"Production browser source maps require ALLOW_SOURCE_MAPS_IN_PROD=true",
		);
	});
});
