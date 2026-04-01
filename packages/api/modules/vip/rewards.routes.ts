import { authed } from '../../libs/context';
import { rewardsService } from './rewards.service';
import { GetRewardsDataInputSchema } from './vip.schema';

export const rewardsRouter = {
	getDashboard: authed
		.input(GetRewardsDataInputSchema)
		.handler(async ({ context }) => {
			const userId = context.userContext.user.id;
			const operatorId = context.userContext.user.activeOperatorId || '';
			return await rewardsService.getRewardsDashboard(userId, operatorId);
		}),
};
