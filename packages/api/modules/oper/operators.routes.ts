/**
 * Operators Routes (oRPC v2)
 *
 * Thin handler — all operator dashboard logic lives in operator.service.ts
 */

import { db } from '@cashflow/core';
import { eventIterator, ORPCError } from '@orpc/server';
import z from 'zod';
import { dailyLoginBonusConfigService } from '../../../../_archive/daily-login-config';
import { authed } from '../../index';
import { streamService } from '../../libs/stream.service';
import { logger } from '../../utils/logger';
import { operatorService } from './operator.service';

const getOverview = authed
	.input(z.object({ includeBots: z.boolean().default(false) }))
	.handler(async ({ context, input }) => {
		const operatorId = context.userContext.user.activeOperatorId;
		return operatorService.getOverview(operatorId, input.includeBots);
	});

const getFinancialSummary = authed
	.input(z.object({ includeBots: z.boolean().default(false) }))
	.handler(async ({ context }) => {
		const operatorId = context.userContext.user.activeOperatorId;
		return operatorService.getFinancialSummary(operatorId, false);
	});

const getOperatorInfo = authed.handler(async ({ context }) => {
	const operatorId = context.userContext.user.activeOperatorId;

	return operatorService.getOperatorInfo(operatorId);
});

const getWithdrawals = authed
	.input(z.object({ includeBots: z.boolean().default(false) }))
	.handler(async ({ context }) => {
		const operatorId = context.userContext.user.activeOperatorId;
		return operatorService.getWithdrawals(operatorId, false);
	});

const getDeposits = authed
	.input(z.object({ includeBots: z.boolean().default(false) }))
	.handler(async ({ context }) => {
		const operatorId = context.userContext.user.activeOperatorId;
		return operatorService.getDeposits(operatorId, false);
	});

const getBiggestWins = authed
	.input(z.object({ includeBots: z.boolean().default(false) }))
	.handler(async ({ context }) => {
		const operatorId = context.userContext.user.activeOperatorId;
		return operatorService.getBiggestWins(operatorId, false);
	});

const getLuckiestWins = authed
	.input(z.object({ includeBots: z.boolean().default(false) }))
	.handler(async ({ context }) => {
		const operatorId = context.userContext.user.activeOperatorId;
		return operatorService.getLuckiestWins(operatorId, false);
	});

const upsertProduct = authed.handler(async ({ context, input }) => {
	const operatorId = context.userContext.user.activeOperatorId;
	return operatorService.upsertProduct(
		operatorId,
		input as Parameters<typeof operatorService.upsertProduct>[1]
	);
});

/**
 * SSE Stream for operator real-time updates.
 *
 * Subscribes to two EventPublisher channels simultaneously:
 *   1. The operator's own channel (keyed by operatorId)
 *   2. The BOT_OP channel, so bot activity is visible across all operator dashboards
 *
 * Both subscriptions are merged via a shared queue. AbortSignal cleanly
 * terminates both subscriptions through standard async-iterator cancellation.
 */
const OperatorEventSchema = z.object({
	type: z.string(),
	data: z.unknown(),
});

type OperatorEvent = z.infer<typeof OperatorEventSchema>;

const stream = authed
	.output(eventIterator(OperatorEventSchema))
	.handler(async function* ({ context, signal }) {
		const operatorId = context.userContext.user.activeOperatorId;

		if (!operatorId) {
			return;
		}

		// Shared queue + resolver for merging two async iterables into one generator.
		const queue: OperatorEvent[] = [];
		let wakeUp: (() => void) | null = null;

		const enqueue = (event: OperatorEvent): void => {
			queue.push(event);
			wakeUp?.();
		};

		// Pump operator-specific events into the shared queue.
		const pumpOperator = async (id: string): Promise<void> => {
			for await (const event of streamService.operatorPublisher.subscribe(id, {
				signal,
			})) {
				logger.debug(
					`[OperatorsStream] Relaying event to operator ${operatorId}: ${event.type}`
				);
				enqueue({ type: event.type, data: event.data });
			}
		};

		// Start pumping the primary operator channel immediately.
		const primaryPump = pumpOperator(operatorId);

		// Optionally start pumping the BOT_OP channel.
		let botPump: Promise<void> = Promise.resolve();
		try {
			const botOp = await db.query.operators.findFirst({
				where: { name: 'BOT_OP' },
			});
			if (botOp) {
				botPump = pumpOperator(botOp.id);
			}
		} catch (err) {
			logger.error(
				'[OperatorsStream] Failed to look up BOT_OP operator: ' +
				(err instanceof Error ? err.message : String(err))
			);
		}

		try {
			while (!signal?.aborted) {
				// Drain everything queued up from both pumps.
				while (queue.length > 0) {
					const event = queue.shift();
					if (event) yield event;
				}

				// Wait for either pump to push something, or for the signal to abort.
				await new Promise<void>((resolve, reject) => {
					wakeUp = resolve;
					signal?.addEventListener(
						'abort',
						() => {
							wakeUp = null;
							reject(new Error('Stream aborted'));
						},
						{ once: true }
					);
				});
			}
		} catch {
			// Signal aborted — fall through to cleanup.
		} finally {
			// Await both pumps so their finally blocks (internal to subscribe) can clean up.
			await Promise.allSettled([primaryPump, botPump]);
		}
	});
const getOperator = authed.handler(async ({ context }) => {
	const result = await operatorService.getOperator(
		context.userContext.user.activeOperatorId
	);
	if (!result) {
		throw new ORPCError('NOT_FOUND', { message: 'No operator found' });
	}
	return result;
});
const getAdminConfig = authed.handler(async ({ context }) => {
	const operatorId = context.userContext.user.activeOperatorId;

	const config =
		await dailyLoginBonusConfigService.getOperatorConfigForAdmin(operatorId);

	if (!config) {
		return {
			exists: false,
			config: null,
		};
	}

	return {
		exists: true,
		config: {
			isEnabled: config.isEnabled,
			day1Config: config.day1Config,
			day2Config: config.day2Config,
			day3Config: config.day3Config,
			day4Config: config.day4Config,
			day5Config: config.day5Config,
			lastValidatedAt: config.lastValidatedAt,
			validationErrors: config.validationErrors,
		},
	};
});

const updateAdminConfig = authed
	.input(
		z.object({
			isEnabled: z.boolean().optional(),
			day1Config: z
				.array(
					z.object({
						segmentId: z.string(),
						label: z.string(),
						rewardType: z.enum(['cash', 'free_spins']),
						rewardAmount: z.number().positive(),
						probability: z.number().min(0).max(1),
					})
				)
				.optional(),
			day2Config: z
				.array(
					z.object({
						segmentId: z.string(),
						label: z.string(),
						rewardType: z.enum(['cash', 'free_spins']),
						rewardAmount: z.number().positive(),
						probability: z.number().min(0).max(1),
					})
				)
				.optional(),
			day3Config: z
				.array(
					z.object({
						segmentId: z.string(),
						label: z.string(),
						rewardType: z.enum(['cash', 'free_spins']),
						rewardAmount: z.number().positive(),
						probability: z.number().min(0).max(1),
					})
				)
				.optional(),
			day4Config: z
				.array(
					z.object({
						segmentId: z.string(),
						label: z.string(),
						rewardType: z.enum(['cash', 'free_spins']),
						rewardAmount: z.number().positive(),
						probability: z.number().min(0).max(1),
					})
				)
				.optional(),
			day5Config: z
				.array(
					z.object({
						segmentId: z.string(),
						label: z.string(),
						rewardType: z.enum(['cash', 'free_spins']),
						rewardAmount: z.number().positive(),
						probability: z.number().min(0).max(1),
					})
				)
				.optional(),
		})
	)
	.handler(async ({ context, input }) => {
		const operatorId = context.userContext.user.activeOperatorId;

		const result = await dailyLoginBonusConfigService.updateOperatorConfig(
			operatorId,
			input
		);

		return result;
	});

export const operatorsRouter = {
	getFinancialSummary,
	getOverview,
	getOperator,
	getOperatorInfo,
	getWithdrawals,
	getDeposits,
	getBiggestWins,
	getLuckiestWins,
	upsertProduct,
	stream,
	getAdminConfig,
	updateAdminConfig,
};
