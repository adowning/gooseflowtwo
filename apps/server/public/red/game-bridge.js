/**
 * ibridge Child Model for Game Communication
 * Consolidates logic from temporary HTML files into unified ibridge child model
 */

// ibridge child model functions that parent can call remotely
const gameModel = {
	game: {
		/**
		 * Initialize game with configuration
		 */
		initialize: function (config) {
			console.log("[GameBridge] Initializing game:", config);

			// Set up game-specific initialization based on provider
			const provider = this.getProviderFromUrl();

			switch (provider) {
				case "netent":
					return this.initializeNetEnt(config);
				case "netgame":
					return this.initializeNetGame(config);
				case "redtiger":
					return this.initializeRedTiger(config);
				case "nolimit":
					return this.initializeNolimit(config);
				default:
					throw new Error(`Unsupported provider: ${provider}`);
			}
		},

		/**
		 * Start the game
		 */
		start: function (sessionData) {
			console.log("[GameBridge] Starting game with session:", sessionData);
			const provider = this.getProviderFromUrl();

			// Provider-specific start logic
			switch (provider) {
				case "netent":
					return this.startNetEnt(sessionData);
				case "netgame":
					return this.startNetGame(sessionData);
				case "redtiger":
					return this.startRedTiger(sessionData);
				case "nolimit":
					return this.startNolimit(sessionData);
				default:
					throw new Error(`Cannot start unsupported provider: ${provider}`);
			}
		},

		/**
		 * Handle balance updates
		 */
		handleBalance: function (balance) {
			console.log("[GameBridge] Balance update:", balance);
			// Update game balance display if needed
			this.updateGameBalance(balance);
		},

		/**
		 * Get current game state
		 */
		getGameState: function () {
			return {
				provider: this.getProviderFromUrl(),
				status: this.getGameStatus(),
				balance: this.getCurrentBalance(),
				timestamp: new Date().toISOString(),
			};
		},

		/**
		 * Exit game
		 */
		exit: function () {
			console.log("[GameBridge] Exiting game");
			const provider = this.getProviderFromUrl();

			// Provider-specific cleanup
			switch (provider) {
				case "netent":
					return this.cleanupNetEnt();
				case "netgame":
					return this.cleanupNetGame();
				case "redtiger":
					return this.cleanupRedTiger();
				case "nolimit":
					return this.cleanupNolimit();
				default:
					this.cleanupGeneric();
			}
		},
	},

	// Provider-specific initialization methods
	initializeNetEnt: function (config) {
		console.log("[GameBridge] NetEnt initialization");

		// NetEnt-specific setup
		if (window.parent && window.parent !== window) {
			parent.postMessage("NLC_LOADED", "*");
		}

		// Set up NetEnt iframe and game configuration
		this.setupNetEntGame(config);

		return Promise.resolve({ success: true, provider: "netent" });
	},

	initializeNetGame: function (config) {
		console.log("[GameBridge] NetGame initialization");

		// NetGame-specific setup
		if (!sessionStorage.getItem("sessionId")) {
			sessionStorage.setItem("sessionId", Math.floor(Math.random() * 1000000));
		}

		// Set up NetGame game environment
		this.setupNetGameGame(config);

		return Promise.resolve({ success: true, provider: "netgame" });
	},

	initializeRedTiger: function (config) {
		console.log("[GameBridge] RedTiger initialization");

		// RedTiger-specific setup with bridge script loading
		return this.setupRedTigerGame(config);
	},

	initializeNolimit: function (config) {
		console.log("[GameBridge] Nolimit initialization");

		// Nolimit-specific setup
		this.setupNolimitGame(config);

		// Initialize Nolimit listeners and event handlers
		this.initializeNolimitListeners();

		return Promise.resolve({ success: true, provider: "nolimit" });
	},

	// Provider-specific start methods
	startNetEnt: function (sessionData) {
		console.log("[GameBridge] Starting NetEnt game");

		// NetEnt game start logic
		this.notifyGameReady("netent");

		return Promise.resolve({ success: true });
	},

	startNetGame: function (sessionData) {
		console.log("[GameBridge] Starting NetGame game");

		// NetGame game start logic
		this.notifyGameReady("netgame");

		return Promise.resolve({ success: true });
	},

	startRedTiger: function (sessionData) {
		console.log("[GameBridge] Starting RedTiger game");

		// RedTiger game start logic with bridge initialization
		return this.initializeRedTigerBridge(sessionData);
	},

	startNolimit: function (sessionData) {
		console.log("[GameBridge] Starting Nolimit game");

		// Nolimit game start logic
		this.notifyGameReady("nolimit");

		return Promise.resolve({ success: true });
	},

	// Provider-specific cleanup methods
	cleanupNetEnt: () => {
		console.log("[GameBridge] Cleaning up NetEnt");
		// NetEnt cleanup logic
		return Promise.resolve({ success: true });
	},

	cleanupNetGame: () => {
		console.log("[GameBridge] Cleaning up NetGame");
		// NetGame cleanup logic
		return Promise.resolve({ success: true });
	},

	cleanupRedTiger: () => {
		console.log("[GameBridge] Cleaning up RedTiger");
		// RedTiger cleanup logic
		return Promise.resolve({ success: true });
	},

	cleanupNolimit: () => {
		console.log("[GameBridge] Cleaning up Nolimit");
		// Nolimit cleanup logic
		return Promise.resolve({ success: true });
	},

	cleanupGeneric: () => {
		console.log("[GameBridge] Generic cleanup");
		return Promise.resolve({ success: true });
	},

	// Utility methods
	getProviderFromUrl: () => {
		const pathParts = window.location.pathname.split("/");
		const gamesIndex = pathParts.indexOf("games");

		if (gamesIndex !== -1 && gamesIndex + 1 < pathParts.length) {
			return pathParts[gamesIndex + 1];
		}

		return "unknown";
	},

	getGameStatus: () => {
		// Determine game status based on current state
		if (document.readyState === "complete") {
			return "ready";
		}
		return "loading";
	},

	getCurrentBalance: () => {
		// Get current balance from game state or storage
		return Number.parseFloat(localStorage.getItem("gameBalance") || "0");
	},

	updateGameBalance: (balance) => {
		localStorage.setItem("gameBalance", balance.toString());
		// Notify parent of balance change
		if (window.parent && window.parent !== window) {
			parent.postMessage(
				{
					type: "balance_update",
					balance: balance,
				},
				"*",
			);
		}
	},

	notifyGameReady: (provider) => {
		if (window.parent && window.parent !== window) {
			parent.postMessage(
				{
					type: "game_ready",
					provider: provider,
				},
				"*",
			);
		}
	},

	setupNetEntGame: (config) => {
		// NetEnt-specific game setup
		console.log("[GameBridge] Setting up NetEnt game with config:", config);

		// Set up resize handler for NetEnt
		const ResizeHandler = () => {
			if (window.parent && window.parent !== window) {
				parent.postMessage("NLC_LOADED", "*");
			}
			const frm = document.getElementById("game");
			if (frm) {
				frm.style.height = `${window.innerHeight}px`;
			}
		};

		window.addEventListener("resize", ResizeHandler);
		window.addEventListener("orientationchange", ResizeHandler);
		ResizeHandler(); // Initial call
	},

	setupNetGameGame: (config) => {
		// NetGame-specific game setup
		console.log("[GameBridge] Setting up NetGame game with config:", config);

		// Set up exit URL handling
		const urlParams = new URLSearchParams(window.location.search);
		const exitUrl = urlParams.get("api_exit") || "";

		// Handle close game messages
		window.addEventListener("message", (ev) => {
			if (ev.data === "CloseGame") {
				const isFramed = window !== window.top;
				if (isFramed) {
					window.parent.postMessage("CloseGame", "*");
				}
				if (exitUrl) {
					window.location.href = exitUrl;
				}
			}
		});
	},

	setupRedTigerGame: (config) => {
		console.log("[GameBridge] Setting up RedTiger game with config:", config);

		// RedTiger uses bridge script pattern
		return new Promise((resolve, reject) => {
			// Load RedTiger bridge script dynamically
			const bridgeScript = document.createElement("script");
			bridgeScript.src = `/games/redtiger/rtg.bridge.js?t=${Date.now()}`;
			bridgeScript.onload = () => {
				console.log("[GameBridge] RedTiger bridge loaded");
				resolve({ success: true });
			};
			bridgeScript.onerror = () => {
				reject(new Error("Failed to load RedTiger bridge script"));
			};
			document.head.appendChild(bridgeScript);
		});
	},

	setupNolimitGame: (config) => {
		console.log("[GameBridge] Setting up Nolimit game with config:", config);

		// Nolimit-specific setup
		// Load axios for HTTP requests
		if (!window.axios) {
			const axiosScript = document.createElement("script");
			axiosScript.src = "https://unpkg.com/axios@1.6.7/dist/axios.min.js";
			document.head.appendChild(axiosScript);
		}
	},

	/**
	 * Initialize Nolimit-specific listeners and setup
	 */
	initializeNolimitListeners: function () {
		console.log("[GameBridge] Initializing Nolimit listeners");

		// Set up message listener for parent communication
		window.addEventListener("message", (event) => {
			this.handleParentMessage(event);
		});

		// Set up Nolimit-specific game event handlers when game loads
		this.setupNolimitGameEvents();
	},

	/**
	 * Handle messages from parent window
	 */
	handleParentMessage: function (event) {
		console.log("[GameBridge] Received parent message:", event.data);

		const data =
			typeof event.data === "string" ? this.safeParse(event.data) : event.data;
		if (!data) return;

		switch (data.type) {
			case "INIT_GAME":
				this.handleInitGame(data);
				break;
			case "balance_update":
				this.handleBalanceUpdate(data);
				break;
			case "game_ready":
				this.handleGameReady(data);
				break;
			default:
				console.log("[GameBridge] Unhandled message type:", data.type);
		}
	},

	/**
	 * Handle game initialization from parent
	 */
	handleInitGame: (data) => {
		if (data.config) {
			gameContext.state.config = { ...data.config };

			if (data.config.authToken) {
				gameContext.state.token = data.config.authToken;
			}
			if (data.config.gameSessionId) {
				gameContext.state.gameSessionId = data.config.gameSessionId;
			}
			if (data.config.userId) {
				gameContext.state.userId = data.config.userId;
			}
		}

		console.log("[GameBridge] Game initialized:", gameContext.state);

		// Notify parent that game is loaded
		if (window.parent && window.parent !== window) {
			parent.postMessage("GAME_LOADED", "*");
		}
	},

	/**
	 * Set up Nolimit game event handlers
	 */
	setupNolimitGameEvents: function () {
		// Wait for Nolimit API to be available
		const checkForNolimitAPI = () => {
			if (window.nolimit?.load) {
				this.initializeNolimitGameInstance();
			} else {
				setTimeout(checkForNolimitAPI, 100);
			}
		};
		checkForNolimitAPI();
	},

	/**
	 * Initialize Nolimit game instance with full configuration
	 */
	initializeNolimitGameInstance: function () {
		console.log("[GameBridge] Initializing Nolimit game instance");

		const queryString = window.location.search;
		const urlParams = new URLSearchParams(queryString);
		const gameName = urlParams.get("gameName");
		const gameVersion = urlParams.get("gameVersion");

		// Process game name with NLC logic (preserve original behavior)
		let _name = gameName;
		if (!_name.includes("NLC")) _name = `${gameName}NLC`;
		const processedGameName = gameName.replace("NLC", "");

		const nolimit = window.nolimit;
		const options = {};

		// Parse all URL parameters
		const query = queryString.substring(1);
		const pairs = query.split("&");
		for (let i = 0; i < pairs.length; i++) {
			const pair = pairs[i].split("=");
			options[pair[0]] = decodeURIComponent(pair[1] || "");
		}

		options.game = processedGameName;
		options.device = options.device || "mobile";

		// Full Nolimit configuration (preserve all original settings)
		const data = {
			operator: "HOMEPAGE_PUBLIC",
			environment: "demo",
			game: options.game,
			device: options.device,
			gameVersion,
			extra: "",
			fullscreen: false,
			autoplay: true,
			localGameScript: `/games/nolimit/${processedGameName}/${gameVersion}/game.js`,
			hideCurrency: true,
			playForFunCurrency: "USD",
			hideExitButton: true,
			useReplayLinkPopup: true,
			googleAnalytics: false,
			lobbyUrl: "/home/index",
			depositUrl: "/game/deposit",
			supportUrl: "/game/support",
			depositEvent: true,
			lobbyEvent: true,
			accountHistoryUrl: "/game/account-history",
			realityCheck: {
				enabled: false,
			},
			quality: "high",
		};

		window.accessToken = gameContext.state.token;
		const api = nolimit.load(data);

		// Set up all event handlers
		this.setupNolimitEventHandlers(api);

		// Store API reference for later use
		gameContext.state.nolimitAPI = api;
	},

	/**
	 * Set up all Nolimit event handlers
	 */
	setupNolimitEventHandlers: function (api) {
		// Exit handler
		api.on("exit", () => {
			console.log("[GameBridge] Exit event received");
			clearInterval(gameContext.state.refreshInterval);

			// Handle navigation based on session storage
			if (sessionStorage.getItem("demo.username") != null) {
				if (window.parent && window.parent !== window) {
					parent.location.href = "/operator/";
				}
			} else {
				if (window.parent && window.parent !== window) {
					parent.location.href = "/";
				}
			}
		});

		// Deposit handler
		api.on("deposit", () => {
			console.log("[GameBridge] Deposit event received");
			if (window.parent && window.parent !== window) {
				parent.postMessage(JSON.stringify({ type: "GO_TO_STORE" }), "*");
			}
		});

		// Idle handler
		api.on("idle", () => {
			console.log("[GameBridge] Idle event received");
		});

		// Busy handler
		api.on("busy", () => {
			console.log("[GameBridge] Busy event received");
		});

		// Balance handler
		api.on("balance", (balance) => {
			console.log("[GameBridge] Balance event received:", balance);
			if (window.parent && window.parent !== window) {
				parent.postMessage(
					JSON.stringify({ event: "balance", data: balance }),
					"*",
				);
			}
			this.handleBalance(balance);
		});

		// Ready handler
		api.on("ready", () => {
			console.log("[GameBridge] Ready event received");

			// Notify parent that game is ready
			if (window.parent && window.parent !== window) {
				parent.postMessage("NLC_LOADER_READY", "*");
			}

			// Inject axios into iframe
			try {
				const iframes = document.querySelectorAll("iframe");
				if (iframes[0] && window.axios) {
					iframes[0].contentWindow.axios = window.axios;
				}
			} catch (e) {
				console.log("[GameBridge] Axios injection error:", e);
			}

			// Set up refresh interval
			if (api.call) {
				gameContext.state.refreshInterval = setInterval(() => {
					api.call("refresh");
				}, 10000);
			}

			// Send additional ready notification
			if (window.parent && window.parent !== window) {
				parent.postMessage(JSON.stringify({ type: "NLC_LOADER_READY" }), "*");
			}
		});

		// Generic message handler
		api.on("*", (x) => {
			console.log("[GameBridge] Generic message event:", x);
			if (window.parent && window.parent !== window) {
				parent.postMessage(JSON.stringify({ event: "message" }), "*");
			}
		});

		// Message handler
		api.on("message", (x) => {
			console.log("[GameBridge] Message event:", x);
			if (window.parent && window.parent !== window) {
				parent.postMessage(JSON.stringify({ event: "message" }), "*");
			}
		});
	},

	initializeRedTigerBridge: (sessionData) => {
		console.log("[GameBridge] Initializing RedTiger bridge");

		// RedTiger bridge initialization logic
		if (window.com?.casino?.bridge) {
			const casinoConfig = {
				bridge: {
					token: sessionData.token,
					userId: sessionData.userId,
					// ... other RedTiger config
				},
			};

			window.com.casino.bridge.init(casinoConfig);

			// Hide loading indicator
			const loadingIcon = document.querySelector(".loading-icon");
			if (loadingIcon) {
				loadingIcon.style.display = "none";
			}

			return Promise.resolve({ success: true });
		}
		throw new Error("RedTiger bridge not available");
	},

	/**
	 * Safe JSON parse helper
	 */
	safeParse: (str) => {
		try {
			return JSON.parse(str);
		} catch (e) {
			return null;
		}
	},
};

// ibridge context for shared state and utilities
const gameContext = {
	// Shared utilities
	utils: {
		formatBalance: (amount) =>
			new Intl.NumberFormat("en-US", {
				style: "currency",
				currency: "USD",
			}).format(amount),

		generateSessionId: () =>
			Math.random().toString(36).substring(2) + Date.now().toString(36),

		validateGameState: (state) =>
			state && typeof state === "object" && state.provider,
	},

	// Game state
	state: {
		isInitialized: false,
		currentBalance: 0,
		gameStatus: "loading",
		error: null,
		token: null,
		gameSessionId: null,
		userId: null,
		config: {},
		nolimitAPI: null,
		refreshInterval: null,
	},

	// Provider-specific configurations
	config: {
		netent: {
			baseUrl: "/games/netent",
			iframeId: "game",
		},
		netgame: {
			baseUrl: "/games/netgame",
			sessionKey: "sessionId",
		},
		redtiger: {
			bridgeScript: "/games/redtiger/rtg.bridge.js",
			cdn: "https://cdn-eu.cloudedge.info/all/games/",
		},
		nolimit: {
			axios: "https://unpkg.com/axios@1.6.7/dist/axios.min.js",
		},
	},
};

// Export for use with ibridge
window.gameModel = gameModel;
window.gameContext = gameContext;

console.log("[GameBridge] Enhanced game bridge model and context initialized");
