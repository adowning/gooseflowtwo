/**
 * @file cache/factory.ts
 * @description Factory for creating GenericPersistenceAdapter instances with type-safe entity configurations.
 */

import type { Table, Column } from "drizzle-orm";
import type { Database } from "../connection";
import { useDatabase } from "../connection";
import { GenericPersistenceAdapter } from "./base";

type TableWithId = Table & { id: Column };

// Import table definitions from schema
import { wallets as walletsTable } from "../schema";
import { users as usersTable } from "../schema";
import { gameSessions as gameSessionsTable } from "../schema";
import { operators as operatorsTable } from "../schema";
import { agentProfiles as agentProfilesTable } from "../schema";

// Import draft types from tables
import type {
	Wallet,
	WalletDraft,
	User,
	UserDraft,
	GameSession,
	GameSessionDraft,
	Operator,
	OperatorDraft,
	AgentProfile,
	AgentProfileInsert,
} from "../tables";

/**
 * Union type of all supported entity types
 */
export type EntityType = "wallet" | "user" | "gameSession" | "operator" | "agentProfile";

/**
 * Base entity interface that all entity types must satisfy
 */
interface BaseEntity {
	id: string;
	createdAt?: Date | string;
	updatedAt?: Date;
}

/**
 * Wallet entity configuration
 */
interface WalletEntityConfig {
	table: Table & { id: Column };
	prefix: string;
	toDraft: (entity: Wallet) => WalletDraft;
}

/**
 * User entity configuration
 */
interface UserEntityConfig {
	table: Table & { id: Column };
	prefix: string;
	toDraft: (entity: User) => UserDraft;
}

/**
 * GameSession entity configuration
 */
interface GameSessionEntityConfig {
	table: Table & { id: Column };
	prefix: string;
	toDraft: (entity: GameSession) => GameSessionDraft;
}

/**
 * Operator entity configuration
 */
interface OperatorEntityConfig {
	table: Table & { id: Column };
	prefix: string;
	toDraft: (entity: Operator) => OperatorDraft;
}

/**
 * AgentProfile entity configuration
 */
interface AgentProfileEntityConfig {
	table: Table & { id: Column };
	prefix: string;
	toDraft: (entity: AgentProfile) => AgentProfileInsert;
}

/**
 * Entity configurations mapped by entity type
 */
export const entityConfigs = {
	wallet: {
		table: walletsTable,
		prefix: "wallet:",
		toDraft: (entity: Wallet): WalletDraft => {
			const wallet = entity as Wallet;
			return {
				id: wallet.id,
				userId: wallet.userId,
				operatorId: wallet.operatorId,
				creditBalance: wallet.creditBalance,
				betCount: wallet.betCount,
				totalCreditsBet: wallet.totalCreditsBet,
				totalCreditsWon: wallet.totalCreditsWon,
				wagerRemaining: wallet.wagerRemaining,
				wagerRequirement: wallet.wagerRequirement,
				totalFiatDeposited: wallet.totalFiatDeposited,
				totalCreditsFromDeposits: wallet.totalCreditsFromDeposits,
				totalFiatCashedOut: wallet.totalFiatCashedOut,
				status: wallet.status,
				createdAt: wallet.createdAt ? new Date(wallet.createdAt) : new Date(),
				updatedAt: wallet.updatedAt ? new Date(wallet.updatedAt) : new Date(),
			};
		},
	} as WalletEntityConfig,

	user: {
		table: usersTable,
		prefix: "user:",
		toDraft: (entity: User): UserDraft => {
			const user = entity as User;
			return {
				id: user.id,
				createdAt: user.createdAt ? new Date(user.createdAt) : new Date(),
				updatedAt: user.updatedAt ? new Date(user.updatedAt) : new Date(),
				type: user.type,
				gender: user.gender,
				name: user.name,
				surname: user.surname,
				caption: user.caption,
				username: user.username,
				displayUsername: user.displayUsername,
				email: user.email,
				emailVerified: user.emailVerified,
				avatar: user.avatar,
				category: user.category,
				activeWalletId: user.activeWalletId,
				lastActivity: user.lastActivity ? new Date(user.lastActivity) : undefined,
				age: user.age,
				location: user.location,
				xp: user.xp,
				vipLevel: user.vipLevel,
				activeOperatorId: user.activeOperatorId,
				status: user.status,
				activeGameSessionId: user.activeGameSessionId,
				isBot: user.isBot,
				roles: user.roles,
				phone: user.phone,
				focusedTaskId: user.focusedTaskId,
				prospectivePoints: user.prospectivePoints,
				permissions: user.permissions,
				notifications: user.notifications,
				referralCode: user.referralCode,
				cashtag: user.cashtag,
				cashtagName: user.cashtagName,
				phoneVerified: user.phoneVerified,
			};
		},
	} as UserEntityConfig,

	gameSession: {
		table: gameSessionsTable,
		prefix: "session:",
		toDraft: (entity: GameSession): GameSessionDraft => {
			const session = entity as GameSession;
			return {
				id: session.id,
				userId: session.userId,
				gameId: session.gameId,
				authSessionId: session.authSessionId,
				developer: session.developer,
				walletId: session.walletId,
				operatorId: session.operatorId,
				gameName: session.gameName,
				isBot: session.isBot,
				status: session.status,
				totalWagered: session.totalWagered,
				totalWon: session.totalWon,
				totalBets: session.totalBets,
				gameSessionRtp: session.gameSessionRtp,
				playerStartingBalance: session.playerStartingBalance,
				playerEndingBalance: session.playerEndingBalance,
				durationSeconds: session.durationSeconds,
				sessionData: session.sessionData,
				metadata: session.metadata,
				createdAt: session.createdAt ? new Date(session.createdAt) : new Date(),
				updatedAt: session.updatedAt ? new Date(session.updatedAt) : new Date(),
			};
		},
	} as GameSessionEntityConfig,

	operator: {
		table: operatorsTable,
		prefix: "operator:",
		toDraft: (entity: Operator): OperatorDraft => {
			const operator = entity as Operator;
			return {
				id: operator.id,
				name: operator.name,
				slug: operator.slug,
				ggrSharePercent: operator.ggrSharePercent,
				loyaltyContributionPercent: operator.loyaltyContributionPercent,
				wagerMultiplier: operator.wagerMultiplier,
				weeklyTurnoverCredits: operator.weeklyTurnoverCredits,
				weeklyPayoutCredits: operator.weeklyPayoutCredits,
				weeklyNetGgrCredits: operator.weeklyNetGgrCredits,
				weeklyGgrBonusCredits: operator.weeklyGgrBonusCredits,
				weeklyGgrRealCredits: operator.weeklyGgrRealCredits,
				totalLoyaltyContributionCents: operator.totalLoyaltyContributionCents,
				currentBankCreditBalance: operator.currentBankCreditBalance,
				totalCreditsIssuedFromBank: operator.totalCreditsIssuedFromBank,
				lifetimeGrossCashInCents: operator.lifetimeGrossCashInCents,
				totalDiscountsGrantedCents: operator.totalDiscountsGrantedCents,
				currentPlayerLiabilityCredits: operator.currentPlayerLiabilityCredits,
				emergencyStop: operator.emergencyStop,
				priceLevel: operator.priceLevel,
				prestige: operator.prestige,
				balance: operator.balance,
				isActive: operator.isActive,
				city: operator.city,
				createdAt: operator.createdAt ? new Date(operator.createdAt) : new Date(),
				updatedAt: operator.updatedAt ? new Date(operator.updatedAt) : new Date(),
			};
		},
	} as OperatorEntityConfig,

	agentProfile: {
		table: agentProfilesTable,
		prefix: "agent:",
		toDraft: (entity: AgentProfile): AgentProfileInsert => {
			const profile = entity as AgentProfile;
			return {
				id: profile.id,
				userId: profile.userId,
				isSuperAgent: profile.isSuperAgent,
				parentAgentId: profile.parentAgentId,
				totalCustomers: profile.totalCustomers,
				netCustomers: profile.netCustomers,
				netDeposited: profile.netDeposited,
				totalCommission: profile.totalCommission,
				createdAt: profile.createdAt ? new Date(profile.createdAt) : new Date(),
				updatedAt: profile.updatedAt ? new Date(profile.updatedAt) : new Date(),
			};
		},
	} as AgentProfileEntityConfig,
} as const;

/**
 * Creates a GenericPersistenceAdapter for the specified entity type
 * @param entityType - The type of entity ("wallet" | "user" | "gameSession" | "operator" | "agentProfile")
 * @param db - Optional database instance (defaults to useDatabase())
 * @returns Configured GenericPersistenceAdapter instance
 * @throws Error if entityType is invalid or entity is missing required id
 */
export function createPersistenceAdapter(
	entityType: EntityType,
	db?: Database,
): GenericPersistenceAdapter<BaseEntity, { id?: string; createdAt?: Date }> {
	// Validate entity type exists
	if (!entityConfigs[entityType]) {
		throw new Error(
			`Invalid entity type '${entityType}'. Supported types: ${Object.keys(entityConfigs).join(", ")}`,
		);
	}

	const config = entityConfigs[entityType] as typeof entityConfigs[EntityType] & { table: TableWithId };
	const database = db ?? useDatabase();

	// Type-safe adapter factory with proper validation
	const toInsertFn = (entity: BaseEntity) => {
		// Validate entity has required id field
		const entityId = entity.id;
		if (!entityId) {
			throw new Error(
				`Entity of type '${entityType}' is missing required 'id' field. ` +
					"Cannot persist entity without a valid ID.",
			);
		}

		const draft = config.toDraft(entity as never);
		return draft;
	};

	return new GenericPersistenceAdapter(
		database,
		config.table,
		toInsertFn,
		config.prefix,
	);
}
