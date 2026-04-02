import { z } from 'zod';

export const ServerEnvSchema = z.object({
	DATABASE_URL: z.string().min(1),
	REDIS_URL: z.string().url().optional().default('redis://localhost:6379'),
	NODE_ENV: z
		.enum(['development', 'production', 'test'])
		.default('development'),
	LOG_LEVEL: z
		.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal'])
		.optional(),
	LOG_FORMAT: z.enum(['json', 'pretty']).optional(),

	HOUSE_ID: z.string().min(1),

	CASHAPP_WEBHOOK_SECRET: z.string().optional(),

	// Game Provider API URLs
	HACKSAW_API_BASE_URL: z
		.string()
		.url()
		.default('https://rgs-demo.hacksawgaming.com/api/play'),
	RELAXG_API_BASE_URL: z
		.string()
		.url()
		.default('https://stag-casino-client.api.relaxg.net/engine2/game'),
	CLOUDFLARE_PROXY_URL: z.string().url().optional(),

	server: z
		.object({
			host: z.string().default('localhost'),
			port: z.coerce.number().default(3000),
			url: z.string().default('http://localhost:3000'),
		})
		.default({
			host: 'localhost',
			port: 3000,
			url: 'http://localhost:3000',
		}),

	cors: z
		.object({
			allowedOrigins: z
				.array(z.string())
				.default([
					'http://localhost:5173',
					'http://localhost:5174',
					'http://localhost:5175',
					'http://localhost:3000',
					'https://*.cashflowcasino.com',
					'https://r2hacksaw.cashflowcasino.com',
				]),
		})
		.default({
			allowedOrigins: [
				'http://localhost:5173',
				'http://localhost:5174',
				'http://localhost:5175',
				'http://localhost:3000',
				'https://*.cashflowcasino.com',
				'https://r2hacksaw.cashflowcasino.com',
			],
		}),
	AUTH_COOKIE_DOMAIN: z.string().optional(),
	AUTH_AVATAR_BASE_URL: z
		.string()
		.url()
		.default('https://gameui.cashflowcasino.com/public/avatars'),

	// R2/S3 Storage Configuration for App Updates
	R2_ENDPOINT: z
		.string()
		.url()
		.optional()
		.default(
			'https://d059d559b54c11f29d0b573ee9509f77.r2.cloudflarestorage.com'
		),
	R2_ACCESS_KEY_ID: z.string().optional(),
	R2_SECRET_ACCESS_KEY: z.string().optional(),
	R2_BUCKET_NAME: z.string().optional().default('apkfiles'),
	R2_PUBLIC_URL: z.string().url().optional(),
	// Per-provider R2 bucket URLs for game asset proxying
	R2_BUCKET_SLOTS: z.string().optional().default(''),
	R2_BUCKET_HACKSAW: z.string().optional().default(''),
	R2_BUCKET_KICKASS: z.string().optional().default(''),
	R2_BUCKET_RELAX: z.string().optional().default(''),
	R2_BUCKET_NOLIMIT: z.string().optional().default(''),

	RESEND_API_KEY: z.string().optional(),
	SMTP_FROM_EMAIL: z
		.string()
		.email()
		.optional()
		.default('noreply@email.cashflowcasino.com'),
	SMTP_FROM_NAME: z.string().optional().default('CashFlow Casino'),

	SIMULATION_SAFETY_LATCH: z.string().optional(),
});

// Bun natively loads .env files, so no need for dotenv.
// Use Bun.env for idiomatic access. Fallback to process.env if Bun is not available.
const rawEnv = typeof Bun !== 'undefined' ? Bun.env : process.env;
const parsed = ServerEnvSchema.safeParse(rawEnv);

if (!parsed.success) {
	// Only log detailed errors in development or if explicitly required
	if (rawEnv.NODE_ENV !== 'test') {
		console.error(
			'❌ Invalid environment variables:',
			JSON.stringify(parsed.error.format(), null, 4)
		);
	}
}

// Export the validated environment object.
// Use defaults from the schema if validation fails to avoid immediate crashes,
// but log the error above to alert the developer.
export const env = parsed.success
	? parsed.data
	: (ServerEnvSchema.parse({}) as z.infer<typeof ServerEnvSchema>);

/**
 * Validates that all required environment variables are present in production.
 * Throws an error listing missing variables if any are found.
 * Should be called at server startup before any critical operations.
 */
export function validateProductionEnv(): void {
	if (env.NODE_ENV !== 'production') {
		return;
	}

	// Required secrets for production
	const required: Array<{ key: string; reason: string }> = [
		{ key: 'DATABASE_URL', reason: 'Database connection required' },
		{
			key: 'R2_ACCESS_KEY_ID',
			reason: 'R2/S3 storage required for app updates',
		},
		{
			key: 'R2_SECRET_ACCESS_KEY',
			reason: 'R2/S3 storage required for app updates',
		},
		{ key: 'JWT_SECRET', reason: 'JWT signing required for auth' },
	];

	// Conditionally required: RESEND_API_KEY only if email is enabled
	if (env.RESEND_API_KEY) {
		required.push({ key: 'RESEND_API_KEY', reason: 'Email enabled' });
	}

	const missing = required.filter(({ key }) => !process.env[key]);

	if (missing.length > 0) {
		const errorMessage = [
			'❌ Missing required environment variables in production:',
			...missing.map(({ key, reason }) => `  - ${key}: ${reason}`),
			'',
			'Set these via: fly secrets set KEY=value',
		].join('\n');

		throw new Error(errorMessage);
	}
}
