/**
 * RedTiger Gaming Patch
 * Handles API redirections for RedTiger games
 */
(() => {
	const PROVIDER = "rtg";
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
	const isRtgUrl = (url) => {
		return url.includes("/platform/game/");
	};

	const getRedirectUrl = (urlStr) => {
		if (urlStr.includes("/platform/game/settings")) {
			return `${API_BASE}/api/rtg/platform/game/settings`;
		}
		if (urlStr.includes("/platform/game/spin")) {
			return `${API_BASE}/api/rtg/platform/game/spin`;
		}
		return null;
	};

	// --- Monkey-Patch XMLHttpRequest ---
	const originalXhrOpen = XMLHttpRequest.prototype.open;
	XMLHttpRequest.prototype.open = function (method, url) {
		let urlStr = url ? url.toString() : "";
		const originalUrl = urlStr;

		if (isRtgUrl(urlStr)) {
			const redirectUrl = getRedirectUrl(urlStr);
			if (redirectUrl) {
				urlStr = redirectUrl;
				console.log(
					`[${PROVIDER}Patch] Redirecting XHR:`,
					originalUrl,
					"->",
					urlStr,
				);
			}
		}

		this._url = urlStr;
		const args = Array.from(arguments);
		args[1] = urlStr;
		return originalXhrOpen.apply(this, args);
	};

	const originalXhrSend = XMLHttpRequest.prototype.send;
	XMLHttpRequest.prototype.send = function (_body) {
		const urlStr = this._url ? this._url.toString() : "";

		if (urlStr.includes("/api/")) {
			this.setRequestHeader(
				"Authorization",
				`Bearer ${localStorage.getItem("access_token")}`,
			);
		}

		return originalXhrSend.apply(this, arguments);
	};

	// --- Monkey-Patch fetch ---
	const originalFetch = window.fetch;
	window.fetch = async function (url, options) {
		let urlStr = url ? url.toString() : "";
		const originalUrl = urlStr;
		options = options || {};
		options.headers = options.headers || {};

		let redirected = false;

		if (isRtgUrl(urlStr)) {
			const redirectUrl = getRedirectUrl(urlStr);
			if (redirectUrl) {
				urlStr = redirectUrl;
				redirected = true;
			}
		}

		if (redirected) {
			console.log(
				`[${PROVIDER}Patch] Redirecting fetch:`,
				originalUrl,
				"->",
				urlStr,
			);
			options.headers.Authorization = `Bearer ${localStorage.getItem("access_token")}`;
		}

		const response = await originalFetch.apply(this, [urlStr, options]);

		// Handle errors
		if (!response.ok && redirected) {
			const errorDetails = {
				type: "FETCH_ERROR",
				provider: PROVIDER,
				status: response.status,
				statusText: response.statusText,
				url: urlStr,
				originalUrl: originalUrl,
				timestamp: Date.now(),
			};

			console.error(`[${PROVIDER}Patch] Fetch error:`, errorDetails);

			if (window.parent && window.parent !== window) {
				window.parent.postMessage(errorDetails, "*");
			}
		}

		return response;
	};
})();
