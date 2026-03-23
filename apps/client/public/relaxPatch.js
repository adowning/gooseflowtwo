/**
 * Relax Gaming Patch
 * Handles API redirections and game state monitoring for Relax Gaming games
 */
(() => {
	const originalImage = window.Image;
	window.Image = (width, height) => {
		const img = new originalImage(width, height);
		// Force anonymous CORS on all images so WebGL accepts them
		img.crossOrigin = "anonymous";
		return img;
	};

	// --- Monkey-Patch createElement for 'img' tags ---
	const originalCreateElement = document.createElement;
	document.createElement = function (tagName) {
		const element = originalCreateElement.apply(this, arguments);
		if (tagName.toLowerCase() === "img") {
			element.crossOrigin = "anonymous";
		}
		return element;
	};
	const PROVIDER = "relaxg";
	// const API_BASE = window.location.origin;
	const API_BASE = window.location.origin;

	// --- Initialize from URL params ---
	const params = new URLSearchParams(window.location.search);
	const accessToken = params.get("token");

	if (accessToken) {
		localStorage.setItem("access_token", accessToken);
	}

	const gameId = params.get("gameid");
	if (gameId) {
		localStorage.setItem("gameId", gameId);
	}

	console.log(`[${PROVIDER}Patch] Initialized with apiBase:`, API_BASE);

	// --- URL Matching ---
	const isRelaxGUrl = (url) => {
		// console.log("[Patch] Checking URL", url);
		// if (url.includes('/ping')) return false;
		return url.includes("/engine1/game/") || url.includes("/engine2/game/");
	};

	const getRedirectUrl = (urlStr) => {
		if (
			urlStr.includes("/engine2/game/ping") ||
			urlStr.includes("/engine1/game/ping")
		) {
			console.log("[Patch] Redirecting ping", urlStr);
			return `${API_BASE}/api-reference/relaxg/ping`;
		}
		if (
			urlStr.includes("/engine2/game/setrealitychecklimits") ||
			urlStr.includes("/engine1/game/setrealitychecklimits")
		) {
			console.log("[Patch] Redirecting setrealitychecklimits", urlStr);
			return `${API_BASE}/api-reference/relaxg/setrealitychecklimits`;
		}
		if (
			urlStr.includes("/engine2/game/funmoneylogin") ||
			urlStr.includes("/engine1/game/funmoneylogin")
		) {
			// console.log("[Patch] Redirecting funmoneylogin", urlStr);
			return `${API_BASE}/api-reference/relaxg/funmoneylogin`;
		}
		if (
			urlStr.includes("/engine2/game/play") ||
			urlStr.includes("/engine1/game/play")
		) {
			// console.log("[Patch] Redirecting play", urlStr);
			return `${API_BASE}/api-reference/relaxg/play`;
		}
		if (
			urlStr.includes("/engine2/game/setsavedsettings") ||
			urlStr.includes("/engine1/game/setsavedsettings")
		) {
			// console.log("[Patch] Redirecting setsavedsettings", urlStr);
			return `${API_BASE}/api-reference/relaxg/setsavedsettings`;
		}
		if (
			urlStr.includes("/engine2/game/gamefinished") ||
			urlStr.includes("/engine1/game/gamefinished")
		) {
			// console.log("[Patch] Redirecting gamefinished", urlStr);
			return `${API_BASE}/api-reference/relaxg/gamefinished`;
		}

		return null;
	};

	const getGameNameFromUrl = () => {
		const getSlug = (urlStr) => {
			try {
				if (!urlStr) return null;
				const u = new URL(urlStr);
				// Split path and get last non-empty segment
				const parts = u.pathname.split("/").filter((p) => p.length > 0);
				const last = parts.pop();
				// Filter out common utility words to avoid bad matches
				if (
					last &&
					![
						"play",
						"game",
						"enter",
						"api",
						"hacksaw",
						"relaxg",
						"undefined",
					].includes(last.toLowerCase())
				) {
					return last;
				}
				return null;
			} catch (e) {
				return null;
			}
		};

		let gameName = null;

		// 1. Try parent location (if accessible)
		try {
			if (window.parent !== window && window.parent.location.href) {
				gameName = getSlug(window.parent.location.href);
			}
		} catch (e) {
			/* cross-origin */
		}

		// 2. Try referrer
		if (!gameName) {
			gameName = getSlug(document.referrer);
		}

		// 3. Fallback to current location (unlikely but possible if top-level)
		if (!gameName) {
			gameName = getSlug(window.location.href);
		}

		return gameName;
	};

	// --- Fake "no win" response for error recovery ---
	const createFakeNoWinResponse = (overrides) => {
		const defaults = {
			ba: 200,
			sid: "",
		};
		const config = { ...defaults, ...overrides };

		return {
			correspondingBa: config.ba,
			generations: [
				{
					multiplierAfter: 1,
					symbolsAfter: [
						["L11", "H3", "L11", "L11"],
						["M5", "H2", "L9", "L9"],
						["M6", "M7", "M7", "M7"],
						["L11", "L11", "H3", "M7"],
						["L9", "L9", "M7", "H1"],
						["L11", "L11", "L9", "L9"],
					],
					removedSymbols: [],
					multiplier: 1,
					reelHeight: 4,
					winnings: [],
					symbols: [
						["L11", "H3", "L11", "L11"],
						["M5", "H2", "L9", "L9"],
						["M6", "M7", "M7", "M7"],
						["L11", "L11", "H3", "M7"],
						["L9", "L9", "M7", "H1"],
						["L11", "L11", "L9", "L9"],
					],
					bigSymbols: [],
					runningTotal: 0,
					initialRemove: [],
					ways: 4096,
					superFreespins: false,
					freespins_triggered: false,
					fullSymbols: [
						["M7", "M7", "M7", "L11", "L11", "H3", "L11", "L11"],
						["H4", "H4", "M5", "L9", "M5", "H2", "L9", "L9"],
						["L10", "L9", "H2", "H2", "M6", "M7", "M7", "M7"],
						["L12", "M7", "L10", "L10", "L11", "L11", "H3", "M7"],
						["L10", "L11", "H1", "L9", "L9", "L9", "M7", "H1"],
						["H2", "L11", "L11", "M8", "L11", "L11", "L9", "L9"],
					],
					bigSymbolsAfter: [],
					fullSymbolsAfter: [
						["M7", "M7", "M7", "L11", "L11", "H3", "L11", "L11"],
						["H4", "H4", "M5", "L9", "M5", "H2", "L9", "L9"],
						["L10", "L9", "H2", "H2", "M6", "M7", "M7", "M7"],
						["L12", "M7", "L10", "L10", "L11", "L11", "H3", "M7"],
						["L10", "L11", "H1", "L9", "L9", "L9", "M7", "H1"],
						["H2", "L11", "L11", "M8", "L11", "L11", "L9", "L9"],
					],
					reelHeightsAfter: 4,
				},
			],
			winCapReached: false,
			superFreespins: false,
			stats: {
				b: 499800,
				fm: 100000,
				currency: "FUN",
				realityCheck: {
					result: 0,
					sessionMinutes: 0,
					lossLimit: null,
					winSum: 0,
					resetedResult: 0,
					hardErrors: false,
					totalSessionMinutes: 0,
					sessionLimitSeconds: null,
					betSum: 0,
					containedRoundBetSum: 0,
					containedRoundWinSum: 0,
					status: "ok",
				},
			},
			betMode: 0,
			payTokens: false,
			ended: true,
			subgameTriggered: false,
			roundType: "demo",
			buyFeature: false,
			buyFeatureMode: 0,
			roundId: 0,
			win: 0,
			ba: config.ba,
			sid: config.sid,
		};
	};

	// --- Monkey-Patch XMLHttpRequest ---
	const originalXhrOpen = XMLHttpRequest.prototype.open;

	// Store original property descriptors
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

	XMLHttpRequest.prototype.open = function (method, url) {
		let urlStr = url ? url.toString() : "";
		const originalUrl = urlStr;

		if (isRelaxGUrl(urlStr)) {
			const redirectUrl = getRedirectUrl(urlStr);
			if (redirectUrl) {
				urlStr = redirectUrl;
				// Silently redirect
			}
			this._errorNotified = false;
			this._patchedUrl = urlStr;

			// Override status getter
			Object.defineProperty(this, "status", {
				get: function () {
					const realStatus = originalStatusDesc.get.call(this);

					// If request is complete and has error status
					if (this.readyState === 4 && realStatus !== 200 && realStatus !== 0) {
						// Send error notification to parent (once)
						if (!this._errorNotified) {
							this._errorNotified = true;

							let errorMsg = "";
							try {
								errorMsg = originalResponseTextDesc.get.call(this);
								try {
									errorMsg = JSON.parse(errorMsg);
								} catch (e) {}
							} catch (e) {}

							const errorDetails = {
								type: "FETCH_ERROR",
								provider: PROVIDER,
								status: realStatus,
								message: errorMsg,
								url: this._patchedUrl || urlStr,
								timestamp: Date.now(),
							};

							// Silently intercept error

							if (window.parent && window.parent !== window) {
								window.parent.postMessage(errorDetails, "*");
							}
						}

						// Return fake success status to game client
						return 200;
					}

					return realStatus;
				},
				configurable: true,
			});

			// Override statusText getter
			Object.defineProperty(this, "statusText", {
				get: function () {
					const realStatus = originalStatusDesc.get.call(this);
					if (this.readyState === 4 && realStatus !== 200 && realStatus !== 0) {
						return "OK";
					}
					return originalStatusTextDesc.get.call(this);
				},
				configurable: true,
			});

			// Override responseText getter
			Object.defineProperty(this, "responseText", {
				get: function () {
					const realStatus = originalStatusDesc.get.call(this);
					if (this.readyState === 4 && realStatus !== 200 && realStatus !== 0) {
						return JSON.stringify(createFakeNoWinResponse());
					}
					return originalResponseTextDesc.get.call(this);
				},
				configurable: true,
			});

			// Override response getter
			Object.defineProperty(this, "response", {
				get: function () {
					const realStatus = originalStatusDesc.get.call(this);
					if (this.readyState === 4 && realStatus !== 200 && realStatus !== 0) {
						// Return object if responseType is json, otherwise string
						if (this.responseType === "json" || this.responseType === "") {
							return createFakeNoWinResponse();
						}
						return JSON.stringify(createFakeNoWinResponse());
					}
					return originalResponseDesc.get.call(this);
				},
				configurable: true,
			});
		}

		this._url = urlStr;
		const args = Array.from(arguments);
		args[1] = urlStr;
		return originalXhrOpen.apply(this, args);
	};

	const originalXhrSend = XMLHttpRequest.prototype.send;

	XMLHttpRequest.prototype.send = function (_body) {
		const urlStr = this._url ? this._url.toString() : "";

		if (urlStr.includes("/api/") || urlStr.includes("/api-reference/")) {
			this.setRequestHeader(
				"Authorization",
				`Bearer ${localStorage.getItem("access_token")}`,
			);
			const gameName = getGameNameFromUrl();
			if (gameName) {
				this.setRequestHeader("X-GameName", gameName);
			}
		}

		return originalXhrSend.apply(this, arguments);
	};

	// --- Monkey-Patch fetch ---
	const originalFetch = window.fetch;

	window.fetch = async function (url, options) {
		let urlStr = url ? url.toString() : "";
		console.log("[RelaxPatch] url orig:", urlStr);

		const originalUrl = urlStr;
		options = options || {};
		options.headers = options.headers || {};

		let redirected = false;
		// console.log("[Patch] Fetching", urlStr);
		if (isRelaxGUrl(urlStr)) {
			const redirectUrl = getRedirectUrl(urlStr);
			if (redirectUrl) {
				urlStr = redirectUrl;
				redirected = true;

				// Notify parent on game start
				if (
					urlStr.includes("funmoneylogin") &&
					window.parent &&
					window.parent !== window
				) {
					window.parent.postMessage({ type: "gameStarted", url: urlStr }, "*");
				}
			}
		}

		if (redirected) {
			// Silently redirect fetch
			options.headers.Authorization = `Bearer ${localStorage.getItem("access_token")}`;
			const gameName = getGameNameFromUrl();
			if (gameName) {
				options.headers["X-GameName"] = gameName;
			}
		}
		console.log("[RelaxPatch] url modded:", urlStr);
		const response = await originalFetch.apply(this, [urlStr, options]);

		// Handle errors ONLY for redirected Relax URLs - return fake response to prevent crash
		if (redirected && !response.ok) {
			let errorData;
			try {
				errorData = await response.clone().json();
			} catch (e) {
				try {
					errorData = await response.clone().text();
				} catch (e2) {
					errorData = response.statusText;
				}
			}

			const errorDetails = {
				type: "FETCH_ERROR",
				provider: PROVIDER,
				status: response.status,
				statusText: response.statusText,
				message: errorData,
				url: urlStr,
				originalUrl: originalUrl,
				timestamp: Date.now(),
			};

			// Silently notify parent window for modal
			if (window.parent && window.parent !== window) {
				window.parent.postMessage(errorDetails, "*");
			}

			// Return fake success response to game client
			return new Response(JSON.stringify(createFakeNoWinResponse()), {
				status: 200,
				statusText: "OK",
				headers: { "Content-Type": "application/json" },
			});
		}

		return response;
	};

	// --- Game Info Observer ---
	const observeGameInfo = () => {
		let lastBalance = null;
		let lastBet = null;
		let lastWin = null;

		const postToParent = (type, value) => {
			if (window.parent && window.parent !== window) {
				window.parent.postMessage({ type, value, provider: PROVIDER }, "*");
			}
		};

		const checkAndPost = () => {
			// Balance
			const balanceEl = document.querySelector(".balance.info");
			if (balanceEl) {
				const text = balanceEl.querySelector(".text")?.textContent?.trim();
				if (text && text !== lastBalance) {
					lastBalance = text;
					postToParent("balance", text);
				}
			}

			// Bet
			const betEl = document.querySelector(".bet.info");
			if (betEl) {
				const text = betEl.querySelector(".text")?.textContent?.trim();
				if (text && text !== lastBet) {
					lastBet = text;
					postToParent("bet", text);
				}
			}

			// Win
			const winEl = document.querySelector(".win.info");
			if (winEl) {
				const text = winEl.querySelector(".text")?.textContent?.trim();
				if (text && text !== lastWin) {
					lastWin = text;
					postToParent("win", text);
				}
			}
		};

		setTimeout(checkAndPost, 1000);
		setInterval(checkAndPost, 1000);
	};

	// Start observer when DOM is ready
	if (document.readyState === "loading") {
		document.addEventListener("DOMContentLoaded", observeGameInfo);
	} else {
		observeGameInfo();
	}
})();
