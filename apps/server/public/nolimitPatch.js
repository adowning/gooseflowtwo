(() => {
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

	const accessToken = getParam("access_token");
	const gameName = getParam("game");

	console.log(
		"Nolimit Patch Loaded. Token:",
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

		if (currentHost.includes("localhost")) {
			targetHost = "ws://localhost:3000";
		} else if (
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
					`/proxy:${gameName}`,
				);
			}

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

			const timestamp = Date.now();
			const newData = {
				type: "NOLIMIT",
				meta: { timestamp },
				payload: data,
			};
			// console.log("sending: ", JSON.stringify(newData));
			return originalSend.call(this, JSON.stringify(newData));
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
