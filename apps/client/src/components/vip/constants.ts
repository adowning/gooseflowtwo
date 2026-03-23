import type { HowItWorksStep, RewardTier } from "./types";

export const REWARD_TIERS: RewardTier[] = [
  {
    name: "Bronze",
    levels: "Levels 1-10",
    gradient: "linear-gradient(177deg, #E74900 2.23%, #971A3B 51.89%, #45003B 97.3%)",
    icon: "bronze",
    offers: "Bronze Offers",
    luckySpin: { coins: "275K", value: "5.00" },
    levelRewards: { coins: "", value: "0.20", gems: 25 },
    dailyPlayback: { maxCoins: "20K", maxValue: "20.00", percentage: 5 },
  },
  {
    name: "Silver",
    levels: "Levels 11-20",
    gradient: "linear-gradient(0deg, #280086 0%, #5F41D5 50.03%, #7B95FF 100%)",
    icon: "silver",
    offers: "Silver Offers",
    luckySpin: { coins: "375K", value: "15.00" },
    levelRewards: { coins: "", value: "6.00", gems: 60 },
    dailyPlayback: { maxCoins: "50K", maxValue: "50.00", percentage: 5 },
  },
  {
    name: "Gold",
    levels: "Levels 21-30",
    gradient: "linear-gradient(3deg, #860002 2.14%, #FF5E00 49.91%, #FFD000 97.67%)",
    icon: "gold",
    offers: "Gold Offers",
    luckySpin: { coins: "400K", value: "20.00" },
    levelRewards: { coins: "", value: "8.00", gems: 45 },
    dailyPlayback: { maxCoins: "75K", maxValue: "75.00", percentage: 5 },
  },
  {
    name: "Platinum",
    levels: "Levels 31-40",
    gradient: "linear-gradient(4deg, #360D5A 2.9%, #6F20A9 49.55%, #B742FF 96.28%)",
    icon: "platinum",
    offers: "Platinum Offers",
    luckySpin: { coins: "500K", value: "30.00" },
    levelRewards: { coins: "", value: "12.50", gems: 45 },
    dailyPlayback: { maxCoins: "100K", maxValue: "100.00", percentage: 5 },
  },
  {
    name: "Sapphire",
    levels: "Levels 41-50",
    gradient: "linear-gradient(0deg, #000286 0%, #2543B8 50.03%, #5375FF 100%)",
    icon: "sapphire",
    offers: "Sapphire Offers",
    luckySpin: { coins: "", value: "15.00" },
    levelRewards: { coins: "", value: "15.00", gems: 50 },
    dailyPlayback: { maxCoins: "", maxValue: "150.00", percentage: 5 },
  },
];

export const HOW_IT_WORKS_STEPS: HowItWorksStep[] = [
  { step: 1, title: "Play games", icon: "1-options" },
  { step: 2, title: "Earn Experience Points", icon: "2-options" },
  { step: 3, title: "Level up", icon: "3-options" },
  { step: 4, title: "Enjoy your rewards!", icon: "4-options" },
];

export interface Tier {
  name: string;
  startLevel: number;
  iconUrl: string;
}

export const tiers: Tier[] = [
  {
    name: "Bronze",
    startLevel: 1,
    iconUrl: "https://images.cashflowcasino.com/frvip/bronze.webp",
  },
  {
    name: "Silver",
    startLevel: 6000,
    iconUrl: "https://images.cashflowcasino.com/frvip/silver.webp",
  },
  {
    name: "Gold",
    startLevel: 33500,
    iconUrl: "https://images.cashflowcasino.com/frvip/gold.webp",
  },
  {
    name: "Platinum",
    startLevel: 111000,
    iconUrl: "https://images.cashflowcasino.com/frvip/platinum.webp",
  },
  {
    name: "Sapphire",
    startLevel: 238500,
    iconUrl: "https://images.cashflowcasino.com/frvip/sapphire.webp",
  },
];

export const xpThresholds: number[] = [
  0,
  100,
  250,
  425,
  500,
  1000,
  1500,
  2500,
  4000,
  6000, // Bronze (1-10)
  6500,
  7500,
  9000,
  11000,
  13500,
  16500,
  20000,
  24000,
  28500,
  33500, // Silver (11-20)
  39000,
  45000,
  51500,
  58500,
  66000,
  74000,
  82500,
  91500,
  101000,
  111000, // Gold (21-30)
  121500,
  132500,
  144000,
  156000,
  168500,
  181500,
  195000,
  209000,
  223500,
  238500, // Platinum (31-40)
  254000,
  270000,
  286500,
  303500,
  321000,
  339000,
  357500,
  376500,
  396000,
  416000, // Sapphire (41-50)
];
