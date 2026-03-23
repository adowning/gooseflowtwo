export interface Env {
  API_URL: string;
  CASHAPP_WEBHOOK_SECRET: string;
}

export default {
  async email(message: any, env: Env, _ctx: any) {
    const allowedSenders = [
      "cash@square.com",
      "cashapp@square.com",
      "cash@cash.app",
      "notifications@cash.app",
    ];
    const sender = message.from.toLowerCase();

    if (!allowedSenders.some((s) => sender.includes(s))) {
      console.log(`Ignoring email from ${message.from}`);
      return;
    }

    const subject = message.headers.get("subject") || "";
    // Raw email includes headers and potentially multiple MIME parts
    const rawEmail = await new Response(message.raw).text();

    console.log(`Processing CashApp email. Subject: ${subject}`);

    // Split headers from body to avoid matching on headers
    const emailParts = rawEmail.split(/\r?\n\r?\n/);
    const bodyPart = emailParts.slice(1).join("\n\n");

    // We clean the body a bit to remove obvious MIME/HTML noise
    const cleanBody = bodyPart
      .replace(/<[^>]*>/g, " ") // Strip HTML
      .replace(/=[0-9A-F]{2}/g, "") // Strip Quoted-Printable artifacts
      .replace(/\s+/g, " "); // Normalize whitespace

    // Patterns for extracting amount and cashtag
    // We use multiple patterns to handle different email formats (subject vs body, name vs cashtag)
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

    let amount: string | null = null;
    let cashtag: string | null = null;

    // 1. Try to parse from Subject first (often the most reliable for amount)
    for (const pattern of patterns) {
      const match = subject.match(pattern);
      if (match) {
        // If pattern has 2 capture groups, determine which is which
        if (match.length === 3) {
          if (pattern.source.includes("received")) {
            amount = match[1];
            cashtag = match[2];
          } else {
            cashtag = match[1];
            amount = match[2];
          }
        } else if (match.length === 2) {
          // Only amount or cashtag found
          if (pattern.source.includes("sent you")) {
            amount = match[1];
          }
        }
        if (amount || cashtag) break;
      }
    }

    // 2. Try to parse from Body if needed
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

    if (amount && cashtag) {
      const cleanAmount = amount.replace(/,/g, "");
      const amountCents = Math.round(parseFloat(cleanAmount) * 100);
      const cleanCashtag = cashtag.startsWith("$") ? cashtag : `$${cashtag}`;

      console.log(`Found deposit: ${cleanCashtag} sent ${amount} (${amountCents} cents)`);

      try {
        const response = await fetch(env.API_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Auth-Token": env.CASHAPP_WEBHOOK_SECRET,
          },
          body: JSON.stringify({
            cashtag: cleanCashtag,
            amountCents,
          }),
        });

        if (!response.ok) {
          const errorText = await response.text();
          console.error(`API Error (${response.status}): ${errorText}`);
        } else {
          console.log("Successfully notified API of deposit");
        }
      } catch (error) {
        console.error("Failed to fetch API:", error);
      }
    } else {
      console.warn("Could not parse CashApp details from email", {
        subject,
        foundAmount: amount,
        foundCashtag: cashtag,
        bodySnippet: cleanBody.substring(0, 500),
      });
    }
  },
};
