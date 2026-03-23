export class TimeUtils {
  constructor(private timezone: string) {}

  public convertTime(): string {
    const d1 = new Date().toLocaleString("en-US", {
      timeZone: this.timezone,
      hour12: false,
    });
    const tmpT = d1.split(",");
    const tmpT0 = tmpT[0]!.split("/");
    const tmpT1 = tmpT[1]!.trim().split(":");

    if (Number.parseInt(tmpT1[0]!) >= 24) tmpT1[0] = "00";

    // Pad zeros
    for (let i = 0; i < 3; i++) {
      if (Number.parseInt(tmpT1[i]!) < 10) tmpT1[i] = `0${Number.parseInt(tmpT1[i]!)}`;
    }

    if (Number.parseInt(tmpT0[0]!) < 10) tmpT0[0] = `0${Number.parseInt(tmpT0[0]!)}`; // Month
    if (Number.parseInt(tmpT0[1]!) < 10) tmpT0[1] = `0${Number.parseInt(tmpT0[1]!)}`; // Day

    // System.js returned: YYYY-MM-DD HH:mm:ss
    return `${tmpT0[2]}-${tmpT0[0]}-${tmpT0[1]} ${tmpT1.join(":")}`;
  }
}
