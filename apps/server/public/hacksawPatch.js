/**
 * Hacksaw Gaming Patch
 * Handles API redirections for Hacksaw games
 */
(() => {
  window.headerSet = false;
  ("use strict");

  const context = {
    vehicles: {
      getCar(carId) {
        return Promise.resolve({ fake: true, carId });
      },
    },
  };

  const PROVIDER = "hacksaw";
  const API_BASE = "https://api.cashflowcasino.com";

  // --- Initialize from URL params ---
  const params = new URLSearchParams(window.location.search);
  let accessToken = params.get("token");

  if (!accessToken) {
    console.error(
      `[${PROVIDER}Patch] No access token found in URL, checking storage`,
    );
    accessToken = localStorage.getItem("token");
    if (!accessToken) {
      console.error(`[${PROVIDER}Patch] No access token found anywhere`);
      // Don't return - we still need to set up click handlers
    }
  }

  if (accessToken) {
    localStorage.setItem("token", accessToken);
  }

  const gameId = params.get("gameid");
  if (gameId) {
    localStorage.setItem("gameId", gameId);
  }

  console.log(`[${PROVIDER}Patch] Initialized with apiBase:`, API_BASE);

  // --- UI Patch: Hide BalanceItem ---
  const style = document.createElement("style");
  style.innerHTML =
    "#BalanceItem { display: none !important; visibility: hidden !important; }";
  document.head.appendChild(style);

  // --- Game Version Lookup ---
  let gameNumbersData = null;
  let gameNumbersPromise = null;

  const loadGameNumbers = () => {
    if (gameNumbersData) return Promise.resolve(gameNumbersData);
    if (gameNumbersPromise) return gameNumbersPromise;

    console.log(`[${PROVIDER}Patch] Loading game numbersyuyy...`);
    gameNumbersPromise = fetch(`/hacksaw/game-numbers.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`Status ${res.status}`);
        return res.json();
      })
      .then((data) => {
        gameNumbersData = data;
        return data;
      })
      .catch((e) => {
        console.error(`[${PROVIDER}Patch] Failed to load game numbers:`, e);
        gameNumbersPromise = null;
        return null;
      });
    return gameNumbersPromise;
  };
  loadGameNumbers();

  const findVersion = (gId) => {
    if (!gameNumbersData || !gId) return null;
    for (const key in gameNumbersData) {
      if (gameNumbersData[key].id == gId) return gameNumbersData[key].version;
    }
    return null;
  };

  const getRedirectUrl = (urlStr) => {
    // Helper to extract and append query string
    const appendQueryString = (baseUrl, originalUrl) => {
      try {
        const url = new URL(originalUrl, window.location.origin);
        if (url.search) {
          return `${baseUrl}${url.search}`;
        }
      } catch (e) {
        // Fallback: manual query string extraction
        const queryIndex = originalUrl.indexOf("?");
        if (queryIndex !== -1) {
          return `${baseUrl}${originalUrl.substring(queryIndex)}`;
        }
      }
      return baseUrl;
    };

    if (urlStr.includes("/play/authenticate"))
      return appendQueryString(`${API_BASE}/hacksaw/play/authenticate`, urlStr);
    if (urlStr.includes("/play/keepAlive"))
      return appendQueryString(`${API_BASE}/hacksaw/play/keepAlive`, urlStr);
    if (urlStr.includes("/play/bet"))
      return appendQueryString(`${API_BASE}/hacksaw/play/bet`, urlStr);
    if (urlStr.includes("/play/gameLaunch"))
      return appendQueryString(`${API_BASE}/hacksaw/play/gameLaunch`, urlStr);
    if (urlStr.includes("/play/gameError"))
      return appendQueryString(`${API_BASE}/hacksaw/play/gameError`, urlStr);
    if (urlStr.includes("/meta/gameInfo"))
      return appendQueryString(`${API_BASE}/hacksaw/play/gameInfo`, urlStr);
    return urlStr;
  };

  // --- Fake Response Generator ---
  const createFakeNoWinResponse = (overrides) => {
    return {
      round: {
        status: "completed",
        jackpotWin: null,
        roundId: "94761608",
        possibleActions: [],
        events: [
          {
            et: 2,
            etn: "reveal",
            en: "0",
            ba: "0",
            bc: "0",
            wa: "0",
            wc: "0",
            awa: "0",
            awc: "0",
            actions: [],
            c: {
              reelSet: "default",
              stops: ["79", "140", "51", "160", "90", "156"],
              grid: ".-/*0,-1*--.***2,*0./1/)/*-*/1)-",
            },
          },
        ],
      },
      statusCode: 0,
      accountBalance: {
        currencyCode: "EUR",
        balance: "500640",
        realBalance: null,
        bonusBalance: null,
      },
      serverTime: new Date().toISOString(),
    };
  };

  // --- Monkey-Patch XMLHttpRequest ---
  const originalXhrOpen = XMLHttpRequest.prototype.open;
  const originalXhrSend = XMLHttpRequest.prototype.send;

  // Descriptors for getters we need to override
  const originalStatusDesc = Object.getOwnPropertyDescriptor(
    XMLHttpRequest.prototype,
    "status",
  );
  const originalStatusTextDesc = Object.getOwnPropertyDescriptor(
    XMLHttpRequest.prototype,
    "statusText",
  );
  const originalResponseTextDesc = Object.getOwnPropertyDescriptor(
    XMLHttpRequest.prototype,
    "responseText",
  );
  const originalResponseDesc = Object.getOwnPropertyDescriptor(
    XMLHttpRequest.prototype,
    "response",
  );
  const originalGetAllResponseHeaders =
    XMLHttpRequest.prototype.getAllResponseHeaders;
  const originalGetResponseHeader = XMLHttpRequest.prototype.getResponseHeader;

  // Helper to check if URL is the gameInfo endpoint
  const isGameInfoEndpoint = (urlStr) => {
    try {
      const url = new URL(urlStr, window.location.origin);
      return (
        url.pathname === "/meta/gameInfo" ||
        url.pathname.endsWith("/meta/gameInfo")
      );
    } catch {
      // If URL parsing fails, fall back to string includes for path segment matching
      return urlStr.includes("/meta/gameInfo");
    }
  };

  XMLHttpRequest.prototype.open = function (method, url) {
    let urlStr = url ? url.toString() : "";
    const originalUrl = urlStr;
    const originalMethod = method;
    let modifiedMethod = method;
    let isMethodOverridden = false;

    // 1. CHECK REDIRECT
    const redirectUrl = getRedirectUrl(urlStr);
    let isPatched = false;

    if (redirectUrl !== originalUrl) {
      urlStr = redirectUrl;
      isPatched = true;
      console.log(
        `[${PROVIDER}Patch] Redirecting XHR: ${originalUrl} -> ${urlStr}`,
      );
    } else {
      // console.log(`[${PROVIDER}Patch] No redirect for: ${originalUrl}`);
    }

    // 2. METHOD OVERRIDE: Change GET to POST for /meta/gameInfo endpoint
    // Check the ORIGINAL request URL as specified in requirements
    if (
      originalMethod.toUpperCase() === "GET" &&
      isGameInfoEndpoint(originalUrl)
    ) {
      modifiedMethod = "POST";
      isMethodOverridden = true;
      console.log(
        `[${PROVIDER}Patch] Overriding method: GET -> POST for ${originalUrl}`,
      );
    }

    // Attach internal flags to this XHR instance
    this._patchedUrl = urlStr;
    this._isHacksawRequest = isPatched;
    this._errorNotified = false;
    this._methodOverridden = isMethodOverridden;
    this._originalMethod = originalMethod;
    originalXhrSend.onload = () => {
      console.log("XHR Loaded");
    };
    // 2. ERROR MASKING LOGIC (The "Totally Necessary" part)
    // If request is patched, we override getters to hide HTTP errors (500, 402) from the game
    if (isPatched) {
      let gameOnload = null;

      Object.defineProperty(this, "status", {
        get: function () {
          const realStatus = originalStatusDesc.get.call(this);
          // If failed, pretend it succeeded (200)
          if (this.readyState === 4 && realStatus !== 200 && realStatus !== 0) {
            // Notify Parent of actual error
            if (!this._errorNotified) {
              this._errorNotified = true;
              notifyParentOfError(this, realStatus);
            }
            return 200;
          }
          return realStatus;
        },
        configurable: true,
      });

      Object.defineProperty(this, "responseText", {
        get: function () {
          const realStatus = originalStatusDesc.get.call(this);
          // If failed, return fake JSON
          if (this.readyState === 4 && realStatus !== 200 && realStatus !== 0) {
            console.log("sending fake response 1");
            return JSON.stringify(createFakeNoWinResponse());
          }
          // Normal success: check for Insufficient Funds in body
          const txt = originalResponseTextDesc.get.call(this);

          // Unwrap oRPC "json" wrapper if present
          // if (this._isHacksawRequest && this.readyState === 4 && (realStatus === 200 || realStatus === 0)) {
          //    try {
          //      const parsed = typeof txt === 'string' ? JSON.parse(txt) : txt;
          //      if (parsed && typeof parsed === 'object' && "json" in parsed) {
          //        const unwrapped = JSON.stringify(parsed.json);
          //        console.log(`[${PROVIDER}Patch] Unwrapped responseText (length: ${unwrapped.length}) for ${this._patchedUrl}`);
          //        checkInsufficientFunds(unwrapped, this);
          //        return unwrapped;
          //      }
          //    } catch (e) {
          //      console.warn(`[${PROVIDER}Patch] Failed to parse responseText for unwrapping:`, e);
          //    }
          // }
          const nsf = checkInsufficientFunds(txt, this);
          if (nsf) {
            console.log("nsf");
            return JSON.stringify(createFakeNoWinResponse());
          } else {
            return txt;
          }
        },
        configurable: true,
      });

      Object.defineProperty(this, "response", {
        get: function () {
          const realStatus = originalStatusDesc.get.call(this);
          if (this.readyState === 4 && realStatus !== 200 && realStatus !== 0) {
            if (this.responseType === "json" || this.responseType === "") {
              console.log("sending fake response 2");
              return createFakeNoWinResponse();
            }
            console.log("sending fake response 3");
            return JSON.stringify(createFakeNoWinResponse());
          }
          const resp = originalResponseDesc.get.call(this);

          const finalResp = resp;

          // Unwrap oRPC "json" wrapper if present
          // if (this._isHacksawRequest && this.readyState === 4 && (realStatus === 200 || realStatus === 0)) {
          //    if (resp && typeof resp === "object" && "json" in resp) {
          //       console.log(`[${PROVIDER}Patch] Unwrapped response object for ${this._patchedUrl}`);
          //       finalResp = resp.json;
          //    } else if (typeof resp === "string") {
          //       try {
          //         const parsed = JSON.parse(resp);
          //         if (parsed && typeof parsed === "object" && "json" in parsed) {
          //           console.log(`[${PROVIDER}Patch] Unwrapped response string for ${this._patchedUrl}`);
          //           finalResp = JSON.stringify(parsed.json);
          //         } else {
          //            // It's a string but no 'json' property
          //         }
          //       } catch(e) {
          //         // Not valid JSON string
          //       }
          //    } else {
          //       // Debug log with more detail
          //       try {
          //          const debugStr = typeof resp === 'object' ? JSON.stringify(resp) : String(resp);
          //          console.log(`[${PROVIDER}Patch] Response for ${this._patchedUrl} not unwrapped. Type: ${typeof resp}. Content: ${debugStr.substring(0, 100)}...`);
          //       } catch(e) {
          //          console.log(`[${PROVIDER}Patch] Response for ${this._patchedUrl} not unwrapped. Type: ${typeof resp}. (Circular/Unserializable)`);
          //       }
          //    }
          // }

          // Check funds if object or string
          const nsf = checkInsufficientFunds(finalResp, this);
          if (nsf) {
            console.log("nsf");
            // return JSON.stringify(createFakeNoWinResponse());
          } else {
            return finalResp;
          }
        },
        configurable: true,
      });

      // Override header methods to intercept and remove x-win-amount
      Object.defineProperty(this, "getAllResponseHeaders", {
        value: function () {
          const headers = originalGetAllResponseHeaders.call(this);
          // Remove x-win-amount from headers string
          return headers.replace(/x-win-amount:[^\r\n]*(\r\n)?/gi, "");
        },
        configurable: true,
      });

      Object.defineProperty(this, "getResponseHeader", {
        value: function (name) {
          if (name.toLowerCase() === "x-win-amount") {
            return null; // Hide this header from game client
          }
          return originalGetResponseHeader.call(this, name);
        },
        configurable: true,
      });

      // Intercept onload setter to always run our win detection first
      Object.defineProperty(this, "onload", {
        get: () => gameOnload,
        set: (value) => {
          gameOnload = value;
          // setupBetAmountListeners()
          // Wrap the game's onload with our win detection
          const wrappedOnload = (e) => {
            // Check for win amount in response headers
            try {
              const headers = originalGetAllResponseHeaders.call(this);
              const match = headers.match(/x-win-amount:\s*([^\r\n]+)/i);
              console.log(match);
              if (match && match[1] && match[1] !== "" && match[1] !== "0") {
                const winAmount = match[1].trim();
                console.log(`[${PROVIDER}Patch] Win detected: ${winAmount}`);
                if (window.parent && window.parent !== window) {
                  console.log("posting message");
                  window.parent.postMessage(
                    {
                      type: "GAME_WIN",
                      provider: PROVIDER,
                      winAmount: winAmount,
                      timestamp: Date.now(),
                    },
                    "*",
                  );
                }
              }
            } catch (err) {}

            // Call the game's onload handler
            if (gameOnload) {
              gameOnload.call(this, e);
            }
          };
          // Store the wrapped function as the actual handler
          Object.defineProperty(this, "_wrappedOnload", {
            value: wrappedOnload,
            writable: true,
            configurable: true,
          });
        },
        configurable: true,
      });
    }

    // Call original open with potentially modified method and URL
    return originalXhrOpen.call(this, modifiedMethod, urlStr);
  };

  XMLHttpRequest.prototype.send = function (body) {
    const urlStr = this._patchedUrl || "";
    window.parent.postMessage(body, "*");
    // 3. AUTH INJECTION (Crucial modification)
    // If this is one of our redirected requests, ALWAYS add the header.
    if (this._isHacksawRequest || urlStr.includes("/play")) {
      try {
        const token = localStorage.getItem("token");
        console.log(token);
        if (token) {
          this.setRequestHeader("Authorization", `Bearer ${token}`);
          // console.log(`[${PROVIDER}Patch] Added Auth Header to: ${urlStr}`);
        }
      } catch (e) {
        console.warn(`[${PROVIDER}Patch] Failed to set Auth header:`, e);
      }
    }

    // 4. PAYLOAD MODIFICATION (Game Version Fix)
    if (urlStr.includes("/authenticate") && body) {
      body = injectGameVersion(body, urlStr);
    }

    // 5. BODY MODIFICATION (Game Info Query Params)
    // When original URL is /meta/gameInfo, extract query params and put them in body
    if (this._methodOverridden && urlStr.includes("/gameInfo")) {
      try {
        const url = new URL(urlStr);
        const params = Object.fromEntries(url.searchParams.entries());

        // If there's no body, create one with the query params
        // If there's an existing body, merge the query params
        let newBody = params;
        if (body) {
          const parsedBody = typeof body === "string" ? JSON.parse(body) : body;
          newBody = { ...parsedBody, ...params };
        }

        body = JSON.stringify(newBody);

        // Set content-type header for the POST request
        this.setRequestHeader("Content-Type", "application/json");

        console.log(
          `[${PROVIDER}Patch] Moved query params to body for gameInfo:`,
          params,
        );
      } catch (e) {
        console.warn(
          `[${PROVIDER}Patch] Failed to process gameInfo query params:`,
          e,
        );
      }
    }

    // 5.5. WRAP BODY FOR ORPC
    // Wrap the content in a "json" object to match oRPC protocol
    // if (this._isHacksawRequest && body) {
    //   try {
    //     const rawBody = typeof body === "string" ? JSON.parse(body) : body;
    //     body = JSON.stringify({ json: rawBody });
    //   } catch (e) {
    //     console.warn(`[${PROVIDER}Patch] Failed to wrap body for oRPC:`, e);
    //   }
    // }

    // 6. ONLOAD LISTENER (For double-checking funds on success)
    if (this._isHacksawRequest) {
      const originalOnload = this.onload;
      this.onload = (e) => {
        if (this.status === 200) {
          // We can try to read responseText here as a backup check
          try {
            if (this.responseType === "" || this.responseType === "text") {
              const nsf = checkInsufficientFunds(this.responseText, this);
              if (nsf) {
                // return JSON.stringify(createFakeNoWinResponse());
                body = JSON.stringify(createFakeNoWinResponse());
              }
            }
          } catch (err) {}
        }
        if (originalOnload) originalOnload.call(this, e);
      };
    }
    return originalXhrSend.call(this, body);
  };

  // --- Helper Functions ---

  function notifyParentOfError(xhr, realStatus) {
    let errorMsg = "Unknown Error";
    try {
      errorMsg = xhr.responseText || xhr.statusText;
    } catch (e) {}

    const errorDetails = {
      type: "FETCH_ERROR",
      provider: PROVIDER,
      status: realStatus,
      code:
        realStatus === 402 || realStatus === 500
          ? "PAYMENT_REQUIRED"
          : "INTERNAL_ERROR",
      message: errorMsg,
      url: xhr._patchedUrl,
      timestamp: Date.now(),
    };

    console.error(`[${PROVIDER}Patch] XHR Error:`, errorDetails);
    if (window.parent && window.parent !== window) {
      window.parent.postMessage(errorDetails, "*");
    }
  }

  function checkInsufficientFunds(text, xhr) {
    if (xhr._nsfNotified) return false; // Only notify once per request
    const decoder = new TextDecoder("utf-8");
    if (!text) return false;
    let decodedString;
    try {
      decodedString = decoder.decode(text);
    } catch (e) {
      return false;
    }
    let j;
    try {
      j = JSON.parse(decodedString);
    } catch (e) {
      return false;
    }

    if (!j || !j.error) return false;

    // Handle BET_TOO_HIGH — player can afford a lower bet level
    if (j.error === "BET_TOO_HIGH") {
      xhr._nsfNotified = true;
      console.log(
        `[${PROVIDER}Patch] Bet too high detected. Max affordable: ${j.maxAffordableBet}`,
      );
      if (window.parent && window.parent !== window) {
        window.parent.postMessage(
          {
            type: "BET_TOO_HIGH",
            provider: PROVIDER,
            maxAffordableBet: j.maxAffordableBet,
            currentBalance: j.currentBalance,
            message: j.message,
            timestamp: Date.now(),
          },
          "*",
        );
      }
      return true;
    }

    // Handle NSF — true insufficient funds, can't afford any bet
    if (j.error === "NSF") {
      xhr._nsfNotified = true;
      console.log(`[${PROVIDER}Patch] Insufficient funds detected.`);
      if (window.parent && window.parent !== window) {
        window.parent.postMessage(
          {
            type: "INSUFFICIENT_FUNDS",
            provider: PROVIDER,
            timestamp: Date.now(),
          },
          "*",
        );
      }
      return true;
    }

    return false;
  }

  // function checkInsufficientFundsJSON(data, xhr) {
  //   if (xhr._nsfNotified) return;
  //   if (data && data.insufficientFunds === true) {
  //     xhr._nsfNotified = true;
  //     console.log(`[${PROVIDER}Patch] Insufficient funds detected.`);
  //     if (window.parent && window.parent !== window) {
  //       window.parent.postMessage({
  //         type: "INSUFFICIENT_FUNDS",
  //         provider: PROVIDER,
  //         balance: data.accountBalance?.balance || "0",
  //         timestamp: Date.now(),
  //       }, "*");
  //     }
  //   }
  // }

  function injectGameVersion(body, url) {
    try {
      const parsed = typeof body === "string" ? JSON.parse(body) : body;
      if (parsed && typeof parsed === "object" && !parsed.gameVersion) {
        const gId = parsed.gameId || localStorage.getItem("gameId");

        // Sync Fetch fallback if needed (rare)
        if (!gameNumbersData) {
          const req = new XMLHttpRequest();
          originalXhrOpen.call(
            req,
            "GET",
            `${API_BASE}/rpc/hacksaw/game-numbers.json`,
            false,
          ); // Synchronous
          originalXhrSend.call(req, null);
          if (req.status === 200)
            gameNumbersData = JSON.parse(req.responseText);
        }

        const ver = findVersion(gId);
        if (ver) {
          parsed.gameVersion = ver;
          console.log(`[${PROVIDER}Patch] Injected gameVersion: ${ver}`);
          return JSON.stringify(parsed);
        }
      }
      return body; // Return original if no change needed
    } catch (e) {
      return body;
    }
  }

  // --- Bet Amount Button Click Handlers ---
  // Use event delegation to handle dynamically re-rendered buttons
  (function setupBetAmountListeners() {
    console.log(`[${PROVIDER}Patch] Setting up bet amount listeners`);

    const postAmountChange = (action) => {
      console.log(`[${PROVIDER}Patch] BetAmount ${action} clicked`);
      const token = localStorage.getItem("token");
      fetch(`${API_BASE}/hacksaw/amountChanged`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token && { Authorization: `Bearer ${token}` }),
        },
        body: JSON.stringify({ action: action, timestamp: Date.now() }),
      }).catch((e) =>
        console.error(`[${PROVIDER}Patch] Failed to post amount ${action}:`, e),
      );
    };

    // Event delegation - catches clicks even if buttons are re-rendered
    console.log("[hacksawPatch] Adding click listener for bet buttons");
    document.addEventListener("click", (e) => {
      const target = e.target.closest("#BetAmountIncrease, #BetAmountDecrease");
      if (!target) return;

      console.log(`[hacksawPatch] Click detected on ${target.id}`);

      if (target.id === "BetAmountIncrease") {
        postAmountChange("increase");
      } else if (target.id === "BetAmountDecrease") {
        postAmountChange("decrease");
      }
    });

    console.log(
      `[${PROVIDER}Patch] Bet amount click listeners attached via event delegation`,
    );
  })();

// --- UI Patch: Hide CoreOverlay__inner and update BetAmountStaticLabel ---
(function startUiPatchPolling() {
  const applyUiPatches = () => {
    const overlays = document.querySelectorAll(".CoreOverlay__inner");
    overlays.forEach((el) => {
      if (el.style.display !== "none") {
        el.style.display = "none";
      }
    });

    const betLabel = document.getElementById("BetAmountStaticLabel");
    if (betLabel && betLabel.innerHTML !== "BET AMOUNT") {
      betLabel.innerHTML = "BET AMOUNT";
    }
  };

  setInterval(applyUiPatches, 500);
})();
})();
