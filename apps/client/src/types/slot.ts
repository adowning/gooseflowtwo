export type TargetSymbol =
  | "Deposit 1"
  | "Deposit 2"
  | "Deposit 3"
  | "Deposit 4"
  | "Deposit 5"
  | "WILD";
export type MultiplierSymbol = "10%" | "20%" | "30%" | "40%" | "50%";

export interface SpinPayload {
  target: TargetSymbol;
  multiplier: MultiplierSymbol;
  payout: number;
}
