import { describe, expect, test } from "bun:test";

const patterns = [
  // Format: You received $10.00 from $UserCashtag
  /received \$([\d,.]+) from \$([\w-]+)/i,
  // Format: $UserCashtag sent you $10.00
  /\$([\w-]+) sent you \$([\d,.]+)/i,
  // Format: Just received $10.00 from $UserCashtag
  /Just received \$([\d,.]+) from \$([\w-]+)/i,
  // Format with parenthesis: John Doe ($UserCashtag) sent you $10.00
  /\(\$([\w-]+)\) sent you \$([\d,.]+)/i,
  // Format with parenthesis: You received $10.00 from John Doe ($UserCashtag)
  /received \$([\d,.]+) from .* \(\$([\w-]+)\)/i,
  // Subject format: Cash App: .* sent you $10.00
  /Cash App: .* sent you \$([\d,.]+)/i,
];

function parse(subject: string, body: string) {
  let amount: string | null = null;
  let cashtag: string | null = null;

  // Subject parsing
  for (const pattern of patterns) {
    const match = subject.match(pattern);
    if (match) {
      if (match.length === 3) {
        if (pattern.source.includes("received")) {
          amount = match[1];
          cashtag = match[2];
        } else {
          cashtag = match[1];
          amount = match[2];
        }
      } else if (match.length === 2) {
        if (pattern.source.includes("sent you")) {
          amount = match[1];
        }
      }
      if (amount || cashtag) break;
    }
  }

  // Body parsing
  const cleanBody = body.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");
  if (!amount || !cashtag) {
    for (const pattern of patterns) {
      const match = cleanBody.match(pattern);
      if (match) {
        if (match.length === 3) {
          const first = match[1];
          const second = match[2];

          // Heuristic: If one starts with digit/comma/dot, it's the amount
          if (/^[\d,.]+$/.test(first)) {
            amount = amount || first;
            cashtag = cashtag || second;
          } else {
            cashtag = cashtag || first;
            amount = amount || second;
          }
        } else if (match.length === 2) {
          if (pattern.source.includes("$([d,.]+)")) {
            amount = amount || match[1];
          } else {
            cashtag = cashtag || match[1];
          }
        }
      }
    }
  }

  return {
    amount,
    cashtag: cashtag ? (cashtag.startsWith("$") ? cashtag : `$${cashtag}`) : null,
    amountCents: amount ? Math.round(parseFloat(amount.replace(/,/g, "")) * 100) : null,
  };
}

describe("CashApp Parser", () => {
  test("should parse standard received subject", () => {
    const res = parse("You received $10.00 from $JohnDoe", "");
    expect(res.amount).toBe("10.00");
    expect(res.cashtag).toBe("$JohnDoe");
    expect(res.amountCents).toBe(1000);
  });

  test("should parse standard sent subject", () => {
    const res = parse("$JohnDoe sent you $25.50", "");
    expect(res.amount).toBe("25.50");
    expect(res.cashtag).toBe("$JohnDoe");
    expect(res.amountCents).toBe(2550);
  });

  test("should parse Cash App brand subject with body", () => {
    const res = parse("Cash App: John Doe sent you $50.00", "John Doe ($JD123) sent you $50.00");
    expect(res.amount).toBe("50.00");
    expect(res.cashtag).toBe("$JD123");
    expect(res.amountCents).toBe(5000);
  });

  test("should parse received with name and cashtag in parenthesis", () => {
    const res = parse("You received $100.00 from Jane Smith ($JaneS)", "");
    expect(res.amount).toBe("100.00");
    expect(res.cashtag).toBe("$JaneS");
  });

  test("should handle commas in amount", () => {
    const res = parse("You received $1,250.00 from $BigSpender", "");
    expect(res.amount).toBe("1,250.00");
    expect(res.cashtag).toBe("$BigSpender");
    expect(res.amountCents).toBe(125000);
  });

  test("should parse body with HTML noise", () => {
    const body = "<div><p>Good news! <b>$LuckyGuy</b> sent you <b>$7.77</b></p></div>";
    const res = parse("Payment received", body);
    expect(res.amount).toBe("7.77");
    expect(res.cashtag).toBe("$LuckyGuy");
  });
});
