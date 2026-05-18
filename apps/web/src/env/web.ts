import { z } from "zod";

const isProduction = process.env.NODE_ENV === "production";

function defaultStringForLocal({
	schema,
	fallback,
}: {
	schema: z.ZodType<string>;
	fallback: string;
}): z.ZodType<string> | z.ZodDefault<z.ZodType<string>> {
	return isProduction ? schema : schema.default(fallback);
}

const webEnvSchema = z.object({
	// Node
	NODE_ENV: z.enum(["development", "production", "test"]),
	ANALYZE: z.string().optional(),
	NEXT_RUNTIME: z.enum(["nodejs", "edge"]).optional(),

	// Public
	NEXT_PUBLIC_SITE_URL: z.url().default("http://localhost:3000"),
	NEXT_PUBLIC_MARBLE_API_URL: defaultStringForLocal({
		schema: z.url(),
		fallback: "http://localhost:3000",
	}),
	NEXT_PUBLIC_ENABLE_SOURCE_MAPS: z.enum(["true", "false"]).optional(),

	// Server
	DATABASE_URL: defaultStringForLocal({
		schema: z.string().refine(
			(url) =>
				url.startsWith("postgres://") || url.startsWith("postgresql://"),
			"DATABASE_URL must be a postgres:// or postgresql:// URL",
		),
		fallback: "postgres://opencut:opencut@localhost:5432/opencut",
	}),

	BETTER_AUTH_SECRET: defaultStringForLocal({
		schema: z.string().min(32),
		fallback: "local-development-only-secret-change-before-production",
	}),
	UPSTASH_REDIS_REST_URL: defaultStringForLocal({
		schema: z.url(),
		fallback: "http://localhost:8079",
	}),
	UPSTASH_REDIS_REST_TOKEN: defaultStringForLocal({
		schema: z.string(),
		fallback: "local-development-token",
	}),
	MARBLE_WORKSPACE_KEY: defaultStringForLocal({
		schema: z.string(),
		fallback: "local-workspace",
	}),
	FREESOUND_CLIENT_ID: defaultStringForLocal({
		schema: z.string(),
		fallback: "local-freesound-client",
	}),
	FREESOUND_API_KEY: defaultStringForLocal({
		schema: z.string(),
		fallback: "local-freesound-api-key",
	}),
});

export type WebEnv = z.infer<typeof webEnvSchema>;

export const webEnv = webEnvSchema.parse(process.env);
