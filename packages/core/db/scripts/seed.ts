import { drizzle } from 'drizzle-orm/bun-sql/postgres';
import { eq } from 'drizzle-orm';
import type { UserDraft, OperatorDraft, WalletDraft } from '../tables';
import { operators, users, wallets } from '../tables';
import { relations } from '../relations';
import * as schema from '../tables';
import { logger } from '../../utils/logger';

const connectionString = process.env['DATABASE_URL'] || 'postgresql://localhost:5432/cashflow_casino';
const db = drizzle(connectionString, { schema, relations });

async function seed() {
    logger.info('Seeding database...');

    const [goldOperator, silverOperator] = await db
        .insert(operators)
        .values([
            {
                name: 'House',
                slug: 'house',
                code: 'HOUSE',
                apiKeyHash: 'seed_hash_house',
                isActive: true,
            } as OperatorDraft,
            {
                name: 'Silver Slots',
                slug: 'silver-slots',
                code: 'SILVER',
                apiKeyHash: 'seed_hash_silver',
                isActive: true,
            } as OperatorDraft,
        ])
        .returning();
    if (!goldOperator || !silverOperator)
        throw new Error('Failed to create operators');


    logger.info(`Created operators: ${goldOperator.name}, ${silverOperator.name}`);

    const [player1, player2] = await db
        .insert(users)
        .values([
            {
                username: 'asdf',
                displayUsername: 'asdf',
                email: 'asdf@test.com',
                passwordHash: 'asdfasdf',
                activeWalletId: 'placeholder-1',
                activeOperatorId: goldOperator.id,
                status: 'OFFLINE',
            } as UserDraft,
            {
                username: 'player2',
                displayUsername: 'player2',
                email: 'player2@test.com',
                passwordHash: 'seed_hash_2',
                activeWalletId: 'placeholder-2',
                activeOperatorId: silverOperator.id,
                status: 'OFFLINE',
            } as UserDraft,
        ])
        .returning();

    if (!player1 || !player2)
        throw new Error('Failed to create players');


    logger.info(`Created users: ${player1.username}, ${player2.username}`);

    const [wallet1, wallet2] = await db
        .insert(wallets)
        .values([
            { userId: player1.id, operatorId: goldOperator.id, creditBalance: 1000, status: 'active' } as WalletDraft,
            { userId: player2.id, operatorId: silverOperator.id, creditBalance: 750, status: 'active' } as WalletDraft,
        ])
        .returning();

    if (!wallet1 || !wallet2)
        throw new Error('Failed to create wallets');

    logger.info(`Created wallets for users`);

    await db.update(users).set({ activeWalletId: wallet1.id }).where(eq(users.id, player1.id));
    await db.update(users).set({ activeWalletId: wallet2.id }).where(eq(users.id, player2.id));

    logger.info('Seed complete!');
    process.exit(0);
}

seed().catch((err) => {
    logger.error('Seed failed:', err);
    process.exit(1);
});
