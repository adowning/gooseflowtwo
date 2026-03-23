/**
 * 捕鱼游戏常量定义
 * Fish Game Constants
 */

// 路径类型枚举
export enum PathKind {
  SPECIAL = 1,
  SMALL = 2,
  BIG = 3,
  HUGE = 4,
  SHOAL_1 = 5,
  SHOAL_2 = 6,
  SHOAL_3 = 7,
  SHOAL_4 = 8,
  SHOAL_5 = 9,
}

// 房间状态枚举
export enum RoomState {
  WAIT = 0, // 等待状态
  FREE = 1, // 自由捕鱼状态
  LOAD = 2, // 切换场景状态
  SHOAL_1 = 3, // 鱼群状态
  SHOAL_2 = 4, // 鱼群状态
  SHOAL_3 = 5, // 鱼群状态
  SHOAL_4 = 6, // 鱼群状态
  SHOAL_5 = 7, // 鱼群状态
  FLEE = 8, // 鱼群逃跑状态
}

// 子弹类型枚举
export enum BulletType {
  NORMAL = 1, // 普通子弹
  CANNON = 2, // 离子炮
}

// 鱼种类枚举 (1-40)
export enum FishKind {
  KIND_1 = 1,
  KIND_2 = 2,
  KIND_3 = 3,
  KIND_4 = 4,
  KIND_5 = 5,
  KIND_6 = 6,
  KIND_7 = 7,
  KIND_8 = 8,
  KIND_9 = 9,
  KIND_10 = 10,
  KIND_11 = 11,
  KIND_12 = 12,
  KIND_13 = 13,
  KIND_14 = 14,
  KIND_15 = 15,
  KIND_16 = 16,
  KIND_17 = 17,
  KIND_18 = 18,
  KIND_19 = 19,
  KIND_20 = 20, // 企鹅
  KIND_21 = 21, // 李逵
  KIND_22 = 22, // 定屏炸弹
  KIND_23 = 23, // 局部炸弹
  KIND_24 = 24, // 超级炸弹
  KIND_25 = 25, // 大三元1
  KIND_26 = 26, // 大三元2
  KIND_27 = 27, // 大三元3
  KIND_28 = 28, // 大四喜1
  KIND_29 = 29, // 大四喜2
  KIND_30 = 30, // 大四喜3
  KIND_31 = 31, // 鱼王1
  KIND_32 = 32, // 鱼王2
  KIND_33 = 33, // 鱼王3
  KIND_34 = 34, // 鱼王4
  KIND_35 = 35, // 鱼王5
  KIND_36 = 36, // 鱼王6
  KIND_37 = 37, // 鱼王7
  KIND_38 = 38, // 鱼王8
  KIND_39 = 39, // 鱼王9
  KIND_40 = 40, // 鱼王10
}

// 鱼群种类
export enum ShoalKind {
  KIND_1 = 1, // 企鹅场景
  KIND_2 = 2, // 平衡虾场景
  KIND_3 = 3, // 两条鱼圈交接场景
  KIND_4 = 4, // 交叉鱼阵场景
  KIND_5 = 5, // 两条鱼圈旋转场景
}

// 房间最大人数
export const ROOM_CAPACITY = 4 as const;

// 场景最大支持鱼数量
export const MAX_FISH_COUNT = 100 as const;

// 轨迹数量
export const MAX_SMALL_PATH_COUNT = 208 as const;
export const MAX_BIG_PATH_COUNT = 130 as const;
export const MAX_HUGE_PATH_COUNT = 62 as const;
export const MAX_SPECIAL_PATH_COUNT = 24 as const;

export const WAIT_CLIENT_ANI_TIME = 6 as const;
export const MAX_SYNC_FISH_COUNT = 50 as const;

// 鱼分数定义 (min, max) - max为null表示无上限
export const FISH_SCORE: Readonly<Record<number, { min: number; max: number | null }>> = {
  [FishKind.KIND_1]: { min: 2, max: null },
  [FishKind.KIND_2]: { min: 3, max: null },
  [FishKind.KIND_3]: { min: 4, max: null },
  [FishKind.KIND_4]: { min: 5, max: null },
  [FishKind.KIND_5]: { min: 6, max: null },
  [FishKind.KIND_6]: { min: 7, max: null },
  [FishKind.KIND_7]: { min: 8, max: null },
  [FishKind.KIND_8]: { min: 9, max: null },
  [FishKind.KIND_9]: { min: 10, max: null },
  [FishKind.KIND_10]: { min: 11, max: null },
  [FishKind.KIND_11]: { min: 12, max: null },
  [FishKind.KIND_12]: { min: 15, max: null },
  [FishKind.KIND_13]: { min: 18, max: null },
  [FishKind.KIND_14]: { min: 20, max: null },
  [FishKind.KIND_15]: { min: 25, max: null },
  [FishKind.KIND_16]: { min: 30, max: null },
  [FishKind.KIND_17]: { min: 35, max: null },
  [FishKind.KIND_18]: { min: 40, max: 150 }, // 李逵
  [FishKind.KIND_19]: { min: 120, max: 150 }, // 李逵
  [FishKind.KIND_20]: { min: 150, max: null }, // 企鹅
  [FishKind.KIND_21]: { min: 40, max: 300 }, // 李逵
  [FishKind.KIND_22]: { min: 20, max: null }, // 定屏炸弹
  [FishKind.KIND_23]: { min: 0, max: null }, // 局部炸弹
  [FishKind.KIND_24]: { min: 0, max: null }, // 超级炸弹
  [FishKind.KIND_25]: { min: 12, max: null }, // 大三元1
  [FishKind.KIND_26]: { min: 15, max: null }, // 大三元2
  [FishKind.KIND_27]: { min: 21, max: null }, // 大三元3
  [FishKind.KIND_28]: { min: 24, max: null }, // 大四喜1
  [FishKind.KIND_29]: { min: 32, max: null }, // 大四喜2
  [FishKind.KIND_30]: { min: 40, max: null }, // 大四喜3
  [FishKind.KIND_31]: { min: 0, max: null }, // 鱼王1
  [FishKind.KIND_32]: { min: 0, max: null }, // 鱼王2
  [FishKind.KIND_33]: { min: 0, max: null }, // 鱼王3
  [FishKind.KIND_34]: { min: 0, max: null }, // 鱼王4
  [FishKind.KIND_35]: { min: 0, max: null }, // 鱼王5
  [FishKind.KIND_36]: { min: 0, max: null }, // 鱼王6
  [FishKind.KIND_37]: { min: 0, max: null }, // 鱼王7
  [FishKind.KIND_38]: { min: 0, max: null }, // 鱼王8
  [FishKind.KIND_39]: { min: 0, max: null }, // 鱼王9
  [FishKind.KIND_40]: { min: 0, max: null }, // 鱼王10
};

// 房间状态倒计时 (毫秒)
export const RoomStateInterval = {
  WAIT: 1000, // 等待玩家1秒
  FREE: 120000, // 捕鱼场景120秒
  FLEE: 5000, // 鱼群逃跑5秒
  LOAD: 6000, // 切换场景6秒
  SHOAL_1: 42000, // 企鹅场景48秒
  SHOAL_2: 60000, // 平衡虾场景63秒
  SHOAL_3: 40000, // 两条鱼圈交接场景46秒
  SHOAL_4: 47000, // 交叉鱼阵场景53秒
  SHOAL_5: 27000, // 两条鱼圈旋转场景33秒
} as const;

// 鱼类生成间隔 (毫秒)
export const Interval = {
  SMALL_FISH: 10000, // 小型鱼10秒
  MEDIUM_FISH: 20000, // 中型鱼20秒
  FISH_18: 63000, // 李逵
  FISH_19: 80000, // 李逵
  FISH_20: 200000, // 企鹅 (一般不出)
  FISH_KING: 19000, // 鱼王
  FISH_BOMB: 45000, // 炸弹鱼
  FISH_LOCK: 40000, // 锁定鱼
  FISH_SUPERBOMB: 50000, // 超级炸弹
  FISH_BOSS: 40000, // 李逵
  FISH_3YUAN: 30000, // 大三元
  FISH_4XI: 30000, // 大四喜
  FREEZE: 10000, // 冰冻效果
  CANNON: 10000, // 离子炮
} as const;

// 定身效果持续时间 (毫秒)
export const FreezeFishInterval = 10000; // 定身10秒
