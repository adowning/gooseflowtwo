export interface CashAppReceiptData {
  amountCents: number;
  cashtag: string;
  depositId: string;
  username: string;
  timestamp: Date;
}

export function generateCashAppReceipt(data: CashAppReceiptData): string {
  const amount = (data.amountCents / 100).toFixed(2);
  const dateStr = data.timestamp.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const timeStr = data.timestamp.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; background-color: #f5f5f5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <div style="max-width: 400px; margin: 40px auto; background: white; border-radius: 16px; overflow: hidden; box-shadow: 0 2px 12px rgba(0,0,0,0.08);">
    
    <div style="background: #00D632; padding: 32px 24px; text-align: center;">
      <div style="font-size: 14px; color: rgba(255,255,255,0.9); margin-bottom: 8px;">You received</div>
      <div style="font-size: 48px; font-weight: 700; color: white; letter-spacing: -1px;">$${amount}</div>
      <div style="margin-top: 12px; display: inline-block; background: rgba(255,255,255,0.2); border-radius: 20px; padding: 6px 16px;">
        <span style="color: white; font-size: 14px; font-weight: 500;">✓ Completed</span>
      </div>
    </div>

    <div style="padding: 24px;">
      <div style="display: flex; justify-content: space-between; align-items: center; padding: 16px 0; border-bottom: 1px solid #eee;">
        <div>
          <div style="font-size: 12px; color: #888; margin-bottom: 4px;">From</div>
          <div style="font-size: 16px; font-weight: 600; color: #333;">${data.cashtag}</div>
        </div>
        <div style="width: 40px; height: 40px; background: #00D632; border-radius: 50%; display: flex; align-items: center; justify-content: center;">
          <span style="color: white; font-size: 18px; font-weight: 700;">${data.cashtag.charAt(0).toUpperCase()}</span>
        </div>
      </div>

      <div style="padding: 16px 0; border-bottom: 1px solid #eee;">
        <div style="font-size: 12px; color: #888; margin-bottom: 4px;">For</div>
        <div style="font-size: 16px; color: #333;">CashApp Payment</div>
      </div>

      <div style="padding: 16px 0; border-bottom: 1px solid #eee;">
        <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
          <span style="font-size: 13px; color: #888;">Date</span>
          <span style="font-size: 13px; color: #333;">${dateStr}</span>
        </div>
        <div style="display: flex; justify-content: space-between;">
          <span style="font-size: 13px; color: #888;">Time</span>
          <span style="font-size: 13px; color: #333;">${timeStr}</span>
        </div>
      </div>

      <div style="padding: 16px 0; background: #f9f9f9; margin: 16px -24px -24px; padding: 16px 24px; border-radius: 0 0 16px 16px;">
        <div style="font-size: 11px; color: #aaa; text-align: center; margin-bottom: 4px;">Transaction ID</div>
        <div style="font-size: 12px; color: #666; text-align: center; font-family: monospace; word-break: break-all;">${data.depositId}</div>
      </div>
    </div>

  </div>

  <div style="text-align: center; padding: 20px; color: #aaa; font-size: 12px;">
    <div style="margin-bottom: 4px;">CashApp Receipt</div>
    <div>cashapp@cashflowcasino.com</div>
  </div>
</body>
</html>
  `.trim();
}
