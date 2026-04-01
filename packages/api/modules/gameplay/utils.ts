import type { HacksawEvent } from '@cashflow/core/db/tables/types';

/**
 * Round to 2 decimal places to avoid floating-point precision errors
 */
export function roundToCents(value: number): number {
	return Math.round(value * 100) / 100;
}

/**
 * Calculate win amount from Hacksaw events
 * Pure utility function - exported for use by callers
 */
export function calculateWinFromEvents(events: HacksawEvent[]): number {
	let winAmount = 0;
	events.forEach((event) => {
		if (event.wa) {
			winAmount += Number(event.wa);
		}
	});
	return winAmount;
}
