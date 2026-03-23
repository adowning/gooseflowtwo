// OutOfCoins component types and interfaces

export type CoinOffer = {
  id: number;
  name: string;
  amount: string;
  price: string;
  bgImage: string;
  coinImage: string;
};

export type OutOfCoinsProps = {
  onClose?: (id: string) => void;
  onAction?: (id: string, action: () => void) => void;
  gameName: string;
  version: string;
  developer: string;
};

export type OutOfCoinsEmits = {
  close: [id: string];
  purchase: [offerId: string];
  navigate: [destination: "store" | "home"];
};

// export type CountdownTimerConfig = {
//   duration: number
//   onTick?: (remaining: number) => void
//   onComplete?: () => void
//   autoStart?: boolean
//   loop?: boolean
// }

// export type TimerRingConfig = {
//   radius: number
//   strokeWidth: number
//   circumference: number
// }

// export type AnimationConfig = {
//   sparkles: {
//     count: number
//     sizeRange: [number, number]
//     durationRange: [number, number]
//   }
//   stars: {
//     count: number
//     sizeRange: [number, number]
//     durationRange: [number, number]
//     images: readonly string[]
//   }
// }

export type TimerDisplayColors = "red" | "yellow" | "green";

export type PurchaseError = {
  code: string;
  message: string;
  details?: unknown;
};

export type NetworkError = {
  status: number;
  message: string;
  url?: string;
};
