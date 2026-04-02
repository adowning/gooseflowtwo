/**
 * Users Core Service
 *
 * Core user operations: profile management, phone verification, presence.
 * Extracted from users.service.ts monolith.
 */

import { emitValidated, type User } from '@cashflow/core';
import { repositories } from '@cashflow/core/db';
import { ORPCError } from '@orpc/server';
import { logger } from '../../utils/logger';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface UpdateUserData {
	username?: string;
	location?: string;
	gender?: 'male' | 'female' | 'unknown';
	age?: number;
	avatar?: string;
	cashtag?: string;
	cashtagName?: string;
}

export interface UpdateUserResponse {
	success: boolean;
	data: Partial<UpdateUserData>;
}

export interface UpdateBotData {
	isBot?: boolean;
	image?: string;
	emailVerified?: boolean;
}

export interface SendPhoneVerificationData {
	phone: string;
}

export interface SendPhoneVerificationResponse {
	success: boolean;
	message: string;
}

export interface VerifyPhoneCodeData {
	code: string;
}

export interface VerifyPhoneCodeResponse {
	success: boolean;
	message: string;
	phoneVerified: boolean;
}

export interface UserResponse {
	user: import('@cashflow/core').UserWithRelations;
}

export interface OnlineUserSnapshot {
	id: string;
	username: string;
	avatar: string | null;
	operatorId: string;
}

// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------

class UsersCoreService {
	// Maps userId -> Set of unique connection IDs
	private activeConnections = new Map<string, Set<string>>();
	// Caches the snapshot
	private onlineUsers = new Map<string, OnlineUserSnapshot>();

	/**
	 * Gets a user by ID with their active wallet.
	 * Throws ORPCError with code "NOT_FOUND" if user doesn't exist.
	 */
	async getUserById(userId: string): Promise<UserResponse> {
		const userWithWallet = await repositories.user.findWithWallet(userId);

		if (!userWithWallet) {
			throw new ORPCError('NOT_FOUND', { message: 'User not found' });
		}

		return {
			user: userWithWallet as import('@cashflow/core').UserWithRelations,
		};
	}

	/**
	 * Updates a user's profile fields.
	 * Filters out empty updates and sets updatedAt automatically.
	 * Uses UserRepository to ensure cache consistency.
	 */
	async updateUserProfile(
		userId: string,
		data: UpdateUserData
	): Promise<UpdateUserResponse> {
		// eslint-disable-next-line @typescript-eslint/no-unused-vars
		const { id, ...updateData } = data as UpdateUserData & { id?: string };

		if (Object.keys(updateData).length === 0) {
			return { success: true, data: {} };
		}

		const userRepository = repositories.user;
		const updatedUser = await userRepository.update(userId, (user) => ({
			...user,
			...updateData,
			updatedAt: new Date(),
		}));

		if (!updatedUser) {
			throw new ORPCError('NOT_FOUND', { message: 'User not found' });
		}

		return { success: true, data: updateData };
	}

	/**
	 * Updates bot-specific properties for a user.
	 * Uses UserRepository to ensure cache consistency.
	 */
	async updateBotProperties(
		userId: string,
		data: UpdateBotData
	): Promise<{ success: boolean }> {
		const userRepository = repositories.user;

		const updates: Partial<User> = {
			updatedAt: new Date(),
		};

		if (data.isBot !== undefined) {
			updates.isBot = data.isBot;
		}
		if (data.image !== undefined) {
			updates.avatar = data.image;
		}
		if (data.emailVerified !== undefined) {
			updates.emailVerified = data.emailVerified;
		}

		const updatedUser = await userRepository.update(userId, (user) => ({
			...user,
			...updates,
		}));

		if (!updatedUser) {
			throw new ORPCError('NOT_FOUND', { message: 'User not found' });
		}

		return { success: true };
	}

	// In-memory store for verification codes (in production, use Redis)
	private verificationCodes = new Map<
		string,
		{ code: string; expiresAt: number }
	>();

	/**
	 * Sends a phone verification code via SMS.
	 * Stores the code temporarily and sends via TextBee API.
	 */
	async sendPhoneVerificationCode(
		userId: string,
		data: SendPhoneVerificationData
	): Promise<SendPhoneVerificationResponse> {
		const { phone } = data;

		// Validate phone number (basic US format validation)
		const cleanedPhone = phone.replace(/\D/g, '');
		if (cleanedPhone.length !== 10) {
			throw new ORPCError('BAD_REQUEST', {
				message:
					'Invalid phone number. Please provide a 10-digit US phone number.',
			});
		}

		// Generate 4-digit verification code
		const code = Math.floor(1000 + Math.random() * 9000).toString();

		// Store code with 10-minute expiration
		this.verificationCodes.set(userId, {
			code,
			expiresAt: Date.now() + 10 * 60 * 1000,
		});

		const userRepository = repositories.user;
		await userRepository.update(userId, (user) => ({
			...user,
			phone: cleanedPhone,
		}));

		// Send SMS via TextBee API
		const deviceId = '69b9a96e8c7c0dc696c0d76c';
		const apiKey = '3fb29283-2df1-4d26-8bc8-55c3a317cecb';
		const formattedPhone = `+1${cleanedPhone}`;

		try {
			const response = await fetch(
				`https://api.textbee.dev/api/v1/gateway/devices/${deviceId}/send-sms`,
				{
					method: 'POST',
					headers: {
						'Content-Type': 'application/json',
						'x-api-key': apiKey,
					},
					body: JSON.stringify({
						recipients: [formattedPhone],
						message: `Your Cashflow verification code is: ${code}. This code will expire in 10 minutes.`,
					}),
				}
			);

			if (!response.ok) {
				logger.error('Failed to send SMS: ' + (await response.text()));
				throw new ORPCError('INTERNAL_SERVER_ERROR', {
					message: 'Failed to send verification SMS. Please try again.',
				});
			}

			return {
				success: true,
				message: 'Verification code sent successfully.',
			};
		} catch (error) {
			logger.error(
				'Error sending SMS: ' + (error instanceof Error ? error.message : error)
			);
			throw new ORPCError('INTERNAL_SERVER_ERROR', {
				message: 'Failed to send verification SMS. Please try again.',
			});
		}
	}

	/**
	 * Verifies a phone verification code.
	 * Marks phone as verified if code matches.
	 */
	async verifyPhoneCode(
		userId: string,
		data: VerifyPhoneCodeData
	): Promise<VerifyPhoneCodeResponse> {
		const { code } = data;
		const storedVerification = this.verificationCodes.get(userId);

		if (!storedVerification) {
			throw new ORPCError('BAD_REQUEST', {
				message: 'No verification code found. Please request a new code.',
			});
		}

		if (Date.now() > storedVerification.expiresAt) {
			this.verificationCodes.delete(userId);
			throw new ORPCError('BAD_REQUEST', {
				message: 'Verification code has expired. Please request a new code.',
			});
		}

		if (storedVerification.code !== code) {
			throw new ORPCError('BAD_REQUEST', {
				message: 'Invalid verification code. Please try again.',
			});
		}

		const userRepository = repositories.user;

		await userRepository.update(userId, (user) => ({
			...user,
			phoneVerified: true,
		}));

		// Clean up verification code
		this.verificationCodes.delete(userId);

		return {
			success: true,
			message: 'Phone number verified successfully.',
			phoneVerified: true,
		};
	}

	/**
	 * Gets all user IDs, display names, and avatars.
	 */
	async getAllUserNames(): Promise<{
		data: { id: string; displayName: string | null; avatar: string | null }[];
	}> {
		const { db, users } = await import('@cashflow/core');

		const allUsers = await db
			.select({
				id: users.id,
				displayName: users.displayUsername,
				avatar: users.avatar,
			})
			.from(users);

		return {
			data: allUsers,
		};
	}

	// ---------------------------------------------------------------------------
	// Presence
	// ---------------------------------------------------------------------------

	handleConnect(connectionId: string, user: User) {
		const userId = user.id;

		if (!this.activeConnections.has(userId)) {
			this.activeConnections.set(userId, new Set());
		}

		// biome-ignore lint/style/noNonNullAssertion: fixme
		const userConnections = this.activeConnections.get(userId)!;
		userConnections.add(connectionId);

		// Transition: 0 -> 1 (First tab opened)
		if (userConnections.size === 1) {
			const snapshot: OnlineUserSnapshot = {
				id: user.id,
				username: user.displayUsername || user.username || 'Unknown',
				avatar: user.avatar,
				operatorId: user.activeOperatorId,
			};

			this.onlineUsers.set(userId, snapshot);

			// Emitting to eventBus automatically pipes this down the SSE streams
			emitValidated('user.online', {
				userId: snapshot.id,
				operatorId: snapshot.operatorId,
				avatar: snapshot.avatar || '',
				username: snapshot.username,
				activeGameSessionId: '',
			});
		}
	}

	handleDisconnect(connectionId: string, user: User) {
		const userId = user.id;
		const userConnections = this.activeConnections.get(userId);

		if (userConnections) {
			userConnections.delete(connectionId);

			// Transition: 1 -> 0 (All tabs closed)
			if (userConnections.size === 0) {
				this.activeConnections.delete(userId);
				this.onlineUsers.delete(userId);

				emitValidated('user.offline', {
					userId: user.id,
					operatorId: user.activeOperatorId,
				});
			}
		}
	}

	getOnlineUsersSnapshot(): OnlineUserSnapshot[] {
		return Array.from(this.onlineUsers.values());
	}
}

export const usersCoreService = new UsersCoreService();
