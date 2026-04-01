(() => {
	console.log("Nolimit Patch Loaded");
	if (window.__NOLIMIT_PATCH_APPLIED) return;
	window.__NOLIMIT_PATCH_APPLIED = true;

	const OriginalWebSocket = window.WebSocket;
	const activeSockets = [];
	// Helper to get params from current window or parent window
	const getParam = (name) => {
		const currentParams = new URLSearchParams(window.location.search);
		if (currentParams.has(name)) return currentParams.get(name);

		try {
			if (window.parent !== window) {
				const parentParams = new URLSearchParams(window.parent.location.search);
				if (parentParams.has(name)) return parentParams.get(name);
			}
		} catch (e) {
			console.warn("Cannot access parent window params:", e);
		}
		return null;
	};

	const accessToken = getParam("clientToken");
	const gameName = getParam("game");

	// --- Nested Console Proxy ---
	function safeArgs(args) {
		return args.map((arg) => {
			try {
				if (arg instanceof Error) return arg.stack || arg.message;
				return typeof arg === "object" && arg !== null
					? JSON.parse(JSON.stringify(arg))
					: arg;
			} catch (e) {
				return String(arg);
			}
		});
	}

	function patchConsole(targetWindow, namePrefix) {
		if (
			!targetWindow ||
			!targetWindow.console ||
			targetWindow.__CONSOLE_PATCHED
		)
			return;
		targetWindow.__CONSOLE_PATCHED = true;

		const originalLog = targetWindow.console.log;
		const originalWarn = targetWindow.console.warn;
		const originalError = targetWindow.console.error;

		targetWindow.console.log = (...args) => {
			if (window.top)
				window.top.postMessage(
					{
						type: "iframe_console",
						level: "log",
						args: safeArgs([`[${namePrefix}]`, ...args]),
					},
					"*",
				);
			if (originalLog) originalLog.apply(targetWindow.console, args);
		};
		targetWindow.console.warn = (...args) => {
			if (window.top)
				window.top.postMessage(
					{
						type: "iframe_console",
						level: "warn",
						args: safeArgs([`[${namePrefix}]`, ...args]),
					},
					"*",
				);
			if (originalWarn) originalWarn.apply(targetWindow.console, args);
		};
		targetWindow.console.error = (...args) => {
			if (window.top)
				window.top.postMessage(
					{
						type: "iframe_console",
						level: "error",
						args: safeArgs([`[${namePrefix}]`, ...args]),
					},
					"*",
				);
			if (originalError) originalError.apply(targetWindow.console, args);
		};
	}

	function handlePossibleIframe(child) {
		if (child && child.tagName === "IFRAME") {
			try {
				if (child.contentWindow)
					patchConsole(child.contentWindow, "game-iframe");
				child.addEventListener("load", () => {
					if (child.contentWindow)
						patchConsole(child.contentWindow, "game-iframe");
				});
			} catch (e) {
				// ignore cross-origin DOM exceptions
			}
		}
	}

	const originalAppendChild = Node.prototype.appendChild;
	Node.prototype.appendChild = function (child) {
		const result = originalAppendChild.call(this, child);
		handlePossibleIframe(child);
		return result;
	};

	const originalReplaceChild = Node.prototype.replaceChild;
	Node.prototype.replaceChild = function (newChild, oldChild) {
		const result = originalReplaceChild.call(this, newChild, oldChild);
		handlePossibleIframe(newChild);
		return result;
	};

	const originalInsertBefore = Node.prototype.insertBefore;
	Node.prototype.insertBefore = function (newChild, refChild) {
		const result = originalInsertBefore.call(this, newChild, refChild);
		handlePossibleIframe(newChild);
		return result;
	};

	console.log(
		"Nolimit Patch Loaded. ClientToken:",
		accessToken ? "Found" : "Missing",
		"Game:",
		gameName,
	);

	// Replace the global WebSocket constructor
	window.WebSocket = (...args) => {
		const url = args[0];
		console.log("Original WebSocket URL:", url);

		// Determine the target host based on the current window location
		let targetHost;
		const currentHost = window.location.hostname;
		console.log("Current Host:", currentHost);
		if (currentHost.includes("localhost")) {
			targetHost = "ws://localhost:3000";
		} else if (
			currentHost.includes("cashflow-production.fly.dev") ||
			currentHost.includes("dev.cashflowcasino.com") ||
			currentHost.includes("apidev")
		) {
			targetHost = "wss://api.cashflowcasino.com";
		} else {
			// Default to production
			targetHost = "wss://api.cashflowcasino.com";
		}

		// Redirect logic:
		try {
			// Create a URL object to easily parse/modify.
			// If args[0] is relative, we use the targetHost as base (shimmed for URL ctor).
			const originalUrlObj = new URL(url, "http://dummy");

			const newUrl = new URL(targetHost);

			// Preserve path and search params
			newUrl.pathname = originalUrlObj.pathname;
			if (newUrl.pathname.includes("/ws/game")) {
				newUrl.pathname = newUrl.pathname.replace("/ws/game", "/ws/nolimit");
			}
			newUrl.search = originalUrlObj.search;

			// Inject/Replace token and gameName if captured
			if (accessToken) {
				// Replace 'accessToken' with 'token' if it exists in the original search, or append/update 'token'
				if (newUrl.searchParams.has("accessToken")) {
					newUrl.searchParams.delete("accessToken");
				}
				newUrl.searchParams.set("token", accessToken);
			}

			// Adjust path for proxy if gameName is available
			if (gameName && newUrl.pathname.includes("/proxy")) {
				newUrl.pathname = newUrl.pathname.replace(
					"/proxy",
					`/nolimit:${gameName + "NLC"}`,
				);
			}
			newUrl.searchParams.set("gameName", gameName);

			console.log("Redirecting WebSocket to:", newUrl.toString());
			args[0] = newUrl.toString();
		} catch (e) {
			console.error("Error constructing new WebSocket URL:", e);
			// Fallback: just use the targetHost if parsing fails
			args[0] = targetHost;
		}

		// Create the original WebSocket instance with the modified URL
		const ws = new OriginalWebSocket(...args);

		// Track the new socket
		activeSockets.push(ws);

		// Intercept outgoing messages by overriding send on the instance
		const originalSend = ws.send;
		ws.send = function (data) {
			console.log("Intercepting outgoing data:", data);

			let payload = data;
			try {
				if (typeof data === "string") {
					payload = JSON.parse(data);
				}
			} catch (e) {
				// ignore parse error, send as is
			}

			// const timestamp = Date.now()
			// const newData = {
			//   type: 'NOLIMIT',
			//   meta: { timestamp },
			//   payload: payload
			// }
			// console.log("sending: ", JSON.stringify(newData));
			// return originalSend.call(this, JSON.stringify(newData))
			return originalSend.call(this, payload);
		};

		// Optional: Add universal event listeners
		ws.addEventListener("message", (event) => {
			// console.log("Intercepted message:", event.data);
		});

		ws.addEventListener("close", () => {
			console.log("WebSocket closed");
			const index = activeSockets.indexOf(ws);
			if (index > -1) {
				activeSockets.splice(index, 1);
			}
		});

		return ws;
	};
})();
