import { describe, test, expect, mock, beforeEach } from 'bun:test';
import { ORPCError, call } from '@orpc/server';
import type { AppData } from '../../libs/context';

const mockConfirmCashAppDeposit = mock(async (_cashtagName: string, _amountCents: number) => true);

mock.module('./wallet.service', () => ({
	walletService: {
		confirmCashAppDeposit: mockConfirmCashAppDeposit,
	},
}));

const { walletRouter } = await import('./wallet.routes');

const mockContext = {} as AppData;

describe('cashAppWebhook', () => {
	beforeEach(() => {
		mockConfirmCashAppDeposit.mockClear();
		mockConfirmCashAppDeposit.mockImplementation(async () => true);
	});

	test('valid text with From and You received lines → returns { success: true }', async () => {
		const input = {
			raw: {
				raw: {
					text: 'From\n$cashtag123\nYou received\n$50.00',
				},
			},
		};

		const result = await call(walletRouter.cashAppWebhook, input, {
			context: mockContext,
		});

		expect(result).toEqual({ success: true });
		expect(mockConfirmCashAppDeposit).toHaveBeenCalledWith('$cashtag123', 5000);
	});

	test('text without From line → throws BAD_REQUEST', async () => {
		const input = {
			raw: {
				raw: {
					text: 'You received\n$50.00',
				},
			},
		};

		try {
			await call(walletRouter.cashAppWebhook, input, {
				context: mockContext,
			});
			expect(true).toBe(false);
		} catch (error) {
			expect(error).toBeInstanceOf(ORPCError);
			expect((error as ORPCError<string, unknown>).code).toBe('BAD_REQUEST');
			expect((error as ORPCError<string, unknown>).message).toBe('Missing cashtag or amountCents');
		}
	});

	test('text without You received line → throws BAD_REQUEST', async () => {
		const input = {
			raw: {
				raw: {
					text: 'From\n$cashtag123',
				},
			},
		};

		try {
			await call(walletRouter.cashAppWebhook, input, {
				context: mockContext,
			});
			expect(true).toBe(false);
		} catch (error) {
			expect(error).toBeInstanceOf(ORPCError);
			expect((error as ORPCError<string, unknown>).code).toBe('BAD_REQUEST');
			expect((error as ORPCError<string, unknown>).message).toBe('Missing cashtag or amountCents');
		}
	});

	test('walletService.confirmCashAppDeposit returns false → throws NOT_FOUND', async () => {
		mockConfirmCashAppDeposit.mockImplementation(async () => false);

		const input = {
			raw: {
				raw: {
					text: 'From\n$cashtag123\nYou received\n$50.00',
				},
			},
		};

		try {
			await call(walletRouter.cashAppWebhook, input, {
				context: mockContext,
			});
			expect(true).toBe(false);
		} catch (error) {
			expect(error).toBeInstanceOf(ORPCError);
			expect((error as ORPCError<string, unknown>).code).toBe('NOT_FOUND');
			expect((error as ORPCError<string, unknown>).message).toBe('Deposit not found or already processed');
		}
	});

	test('walletService.confirmCashAppDeposit returns false (already processed) → throws NOT_FOUND', async () => {
		mockConfirmCashAppDeposit.mockImplementation(async () => false);

		const input = {
			raw: {
				raw: {
					text: 'From\n$another_user\nYou received\n$25.50',
				},
			},
		};

		try {
			await call(walletRouter.cashAppWebhook, input, {
				context: mockContext,
			});
			expect(true).toBe(false);
		} catch (error) {
			expect(error).toBeInstanceOf(ORPCError);
			expect((error as ORPCError<string, unknown>).code).toBe('NOT_FOUND');
		}
	});
});
