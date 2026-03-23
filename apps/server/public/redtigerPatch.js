/**
 * Red Tiger Gaming Patch - Phase 1.4
 * Intercepts API calls and proxies them through our server
 */
(() => {
	const PROVIDER = "redtiger";
	const API_BASE = window.location.origin;

	// --- Initialize from URL params ---
	const params = new URLSearchParams(window.location.search);
	const accessToken = params.get("token");

	if (accessToken) {
		localStorage.setItem("access_token", accessToken);
	}

	console.log(`[${PROVIDER}Patch] Initialized with apiBase:`, API_BASE);

	// --- URL Pattern Matching ---
	// Matches: https://gserver-*.redtiger.cash/*/platform/game/settings
	// Matches: https://gserver-*.redtiger.cash/*/platform/game/spin
	// Also supports .com domain which is common
	const RTG_URL_PATTERN =
		/^https:\/\/gserver-([^.]+)\.redtiger\.(cash|com)\/([^/]+)\/platform\/game\/(settings|spin)$/;

	const isRedTigerUrl = (url) => {
		console.log(url);
		console.log(RTG_URL_PATTERN.test(url));
		return RTG_URL_PATTERN.test(url);
	};

	const parseRedTigerUrl = (url) => {
		console.log(url);
		let endpoint = "";
		// Only intercept real Red Tiger gserver URLs
		if (RTG_URL_PATTERN.test(url)) {
			if (url.endsWith("spin")) endpoint = "/game/spin";
			else endpoint = "/game/settings";
			return {
				endpoint: endpoint,
				fullUrl: url,
			};
		}
		return null;
	};

	const getRedirectUrl = (endpoint) => {
		return `${API_BASE}/api-reference/redtiger/${endpoint}`;
	};

	// --- Monkey-Patch XMLHttpRequest ---
	const originalXhrOpen = XMLHttpRequest.prototype.open;
	const originalXhrSend = XMLHttpRequest.prototype.send;

	// Store original property descriptors for error interception
	const originalStatusDesc = Object.getOwnPropertyDescriptor(
		XMLHttpRequest.prototype,
		"status",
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
		console.log(url);
		let urlStr = url ? url.toString() : "";
		const originalUrl = urlStr;

		const rtgInfo = parseRedTigerUrl(urlStr);
		if (rtgInfo) {
			this._rtgInfo = rtgInfo;
			this._isRedTigerRequest = true;

			const redirectUrl = getRedirectUrl(rtgInfo.endpoint);
			urlStr = redirectUrl;
			console.log(
				`[${PROVIDER}Patch] Redirecting XHR:`,
				originalUrl,
				"->",
				urlStr,
			);
		}

		this._url = urlStr;
		const args = Array.from(arguments);
		args[1] = urlStr;
		return originalXhrOpen.apply(this, args);
	};

	XMLHttpRequest.prototype.send = function (body) {
		let finalBody = body;

		// If this is a Red Tiger request, inject routing info into body
		if (this._isRedTigerRequest && this._rtgInfo && body) {
			try {
				const parsed = typeof body === "string" ? JSON.parse(body) : body;

				// Inject routing metadata for our proxy
				parsed.temporary = {
					_rtgFullUrl: this._rtgInfo.fullUrl,
				};

				finalBody = JSON.stringify(parsed);
				console.log(
					`[${PROVIDER}Patch] Injected routing info for ${this._rtgInfo.endpoint}`,
					parsed.temporary,
				);
			} catch (e) {
				console.warn(`[${PROVIDER}Patch] Failed to inject routing info:`, e);
			}
		}

		// Add auth header for redirected requests AND direct API calls to our server
		const isOurApi =
			this._url &&
			(this._url.startsWith(API_BASE) ||
				this._url.startsWith("/api") ||
				this._url.startsWith("/rpc"));

		if (this._isRedTigerRequest || isOurApi) {
			const token = localStorage.getItem("access_token");
			if (token) {
				this.setRequestHeader("Authorization", `Bearer ${token}`);
				console.log(`[${PROVIDER}Patch] Added auth header for:`, this._url);
			}
		}

		// Set up error detection on load
		const originalOnload = this.onload;
		this.onload = (e) => {
			if (this._isRedTigerRequest && this.status !== 200) {
				// Error occurred, notify parent
				let errorData;
				try {
					errorData = JSON.parse(this.responseText);
				} catch (e) {
					errorData = this.responseText;
				}

				const errorDetails = {
					type: "FETCH_ERROR",
					provider: PROVIDER,
					status: this.status,
					message: errorData,
					url: this._url,
					originalUrl: this._originalUrl,
					timestamp: Date.now(),
				};

				console.error(
					`[${PROVIDER}Patch] XHR error intercepted:`,
					errorDetails,
				);

				if (window.parent && window.parent !== window) {
					window.parent.postMessage(errorDetails, "*");
				}
			}

			// Check for insufficientFunds flag in successful responses
			if (this._isRedTigerRequest && this.status === 200) {
				try {
					const parsed = JSON.parse(this.responseText);
					if (parsed.insufficientFunds === true) {
						console.log(`[${PROVIDER}Patch] Insufficient funds detected`);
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
					}
				} catch (e) {
					// Ignore parse errors
				}
			}

			if (originalOnload) {
				originalOnload.call(this, e);
			}
		};

		return originalXhrSend.call(this, finalBody);
	};

	// --- Monkey-Patch fetch ---
	// const originalFetch = window.fetch;
	// window.fetch = async function (url, options) {
	//   let urlStr = url ? url.toString() : "";
	//   const originalUrl = urlStr;
	//   options = options || {};
	//   options.headers = options.headers || {};

	//   const rtgInfo = parseRedTigerUrl(urlStr);
	//   if (rtgInfo) {
	//     const redirectUrl = getRedirectUrl(rtgInfo.endpoint);
	//     console.log(
	//       `[${PROVIDER}Patch] Redirecting fetch:`,
	//       originalUrl,
	//       "->",
	//       redirectUrl
	//     );

	//     urlStr = redirectUrl;

	//     // Inject routing info into body
	//     if (options.body) {
	//       try {
	//         let parsed =
	//           typeof options.body === "string"
	//             ? JSON.parse(options.body)
	//             : options.body;
	//         parsed.temporary = {
	//           _rtgFullUrl: rtgInfo.fullUrl,
	//         };
	//         options.body = JSON.stringify(parsed);
	//         console.log(
	//           `[${PROVIDER}Patch] Injected routing info for fetch: ${rtgInfo.fullUrl}`
	//         );
	//       } catch (e) {
	//         console.warn(
	//           `[${PROVIDER}Patch] Failed to inject routing info in fetch:`,
	//           e
	//         );
	//       }
	//     }

	//     // Add auth header
	//     const token = localStorage.getItem("access_token");
	//     if (token) {
	//       options.headers["Authorization"] = `Bearer ${token}`;
	//     }
	//   }

	//   const response = await originalFetch.apply(this, [urlStr, options]);

	//   // Handle errors for Red Tiger requests
	//   if (rtgInfo && !response.ok) {
	//     let errorData;
	//     try {
	//       errorData = await response.clone().json();
	//     } catch (e) {
	//       try {
	//         errorData = await response.clone().text();
	//       } catch (e2) {
	//         errorData = response.statusText;
	//       }
	//     }

	//     const errorDetails = {
	//       type: "FETCH_ERROR",
	//       provider: PROVIDER,
	//       status: response.status,
	//       statusText: response.statusText,
	//       message: errorData,
	//       url: urlStr,
	//       originalUrl: originalUrl,
	//       timestamp: Date.now(),
	//     };

	//     console.error(
	//       `[${PROVIDER}Patch] Fetch error intercepted:`,
	//       errorDetails
	//     );

	//     if (window.parent && window.parent !== window) {
	//       window.parent.postMessage(errorDetails, "*");
	//     }
	//   }

	//   // Check for insufficientFunds in successful responses
	//   if (rtgInfo && response.ok) {
	//     try {
	//       const clonedResponse = response.clone();
	//       const responseData = await clonedResponse.json();
	//       if (responseData.insufficientFunds === true) {
	//         console.log(
	//           `[${PROVIDER}Patch] Insufficient funds detected in fetch`
	//         );
	//         if (window.parent && window.parent !== window) {
	//           window.parent.postMessage(
	//             {
	//               type: "INSUFFICIENT_FUNDS",
	//               provider: PROVIDER,
	//               timestamp: Date.now(),
	//             },
	//             "*"
	//           );
	//         }
	//       }
	//     } catch (e) {
	//       // Ignore parse errors
	//     }
	//   }

	//   return response;
	// };

	// Notify parent that patch is loaded
	console.log(`[${PROVIDER}Patch] Patch loaded successfully`);
})();
