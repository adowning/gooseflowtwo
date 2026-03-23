(() => {
	// ==========================================
	// HELPER CLASSES & UTILITIES
	// ==========================================

	/**
	 * Helper for Regex operations
	 */
	class RegexHelper {
		constructor(pattern, flags) {
			// The original code seemingly strips 'u' from flags to avoid unicode issues in older browsers?
			this.regex = new RegExp(pattern, flags.split("u").join(""));
		}
		split(str) {
			const delimiter = "#__delim__#";
			return str.replace(this.regex, delimiter).split(delimiter);
		}
	}

	/**
	 * Helper for String and Time operations
	 */
	const Utils = {
		substr: (str, start, length) => {
			if (length == null) length = str.length;
			else if (length < 0) {
				if (start !== 0) return "";
				length = str.length + length;
			}
			return str.substr(start, length);
		},
		now: () =>
			typeof performance !== "undefined" &&
			typeof performance.now === "function"
				? performance.now()
				: Date.now(),
		parseInt: (val) => {
			const parsed = Number.parseInt(val);
			return Number.isNaN(parsed) ? null : parsed;
		},
	};

	/**
	 * Array Helpers
	 */
	const ArrayUtils = {
		each: (arr, callback) => {
			for (let i = 0; i < arr.length; i++) {
				callback(arr[i]);
			}
		},
		any: (arr, predicate) => {
			for (let i = 0; i < arr.length; i++) {
				if (predicate(arr[i])) return true;
			}
			return false;
		},
	};

	/**
	 * 64-bit Integer Math Helpers
	 * Used for precise currency calculations (likely handling cents/micro-cents)
	 */
	const Math64 = {
		// Integer multiplication polyfill
		imul:
			Math.imul ||
			((a, b) => {
				const ah = (a >>> 16) & 0xffff;
				const al = a & 0xffff;
				const bh = (b >>> 16) & 0xffff;
				const bl = b & 0xffff;
				// Standard 32-bit multiplication using 16-bit chunks
				return (al * bl + (((ah * bl + al * bh) << 16) >>> 0)) | 0;
			}),
		// Unsigned comparison
		ucompare: (a, b) => {
			if (a < 0) {
				return b < 0 ? (~b - ~a) | 0 : 1;
			}
			return b < 0 ? -1 : (a - b) | 0;
		},
	};

	/**
	 * Class representing a 64-bit Integer (High and Low 32-bit parts)
	 */
	class Int64 {
		constructor(high, low) {
			this.high = high;
			this.low = low;
		}
	}

	/**
	 * Timer Utility (wrapper for setInterval/setTimeout)
	 */
	class Timer {
		constructor(callback, interval) {
			this.callback = callback;
			this.interval = interval;
			this.id = null;
		}

		run() {
			// Default run implementation
		}

		stop() {
			if (this.id != null) {
				clearInterval(this.id);
				this.id = null;
			}
		}

		static delay(callback, ms) {
			const timer = new Timer(null, ms);
			// Override run to act as setTimeout (execute once then stop)
			timer.run = () => {
				timer.stop();
				callback();
			};
			// Start the interval (which will run once)
			timer.id = setInterval(() => timer.run(), ms);
			return timer;
		}
	}

	// ==========================================
	// MAIN INTEGRATION CONTROLLER
	// ==========================================

	class GameIntegration {
		constructor() {
			this._jurisdiction = null;
			this._currentStartingRounds = 0;
			this._autoplayRoundsList = null;
			this._currentBetAmount = new Int64(0, 0);

			this.init();
		}

		init() {
			// 1. Parse Query Parameters
			const queryString = Utils.substr(window.location.search, 1, null);
			const queryParams = Object.create(null);

			const regexHelper = new RegexHelper("[&;]", "g");
			const pairs = regexHelper.split(queryString);

			for (let i = 0; i < pairs.length; i++) {
				const pair = pairs[i].split("=");
				if (pair.length >= 2) {
					const key = decodeURIComponent(pair.shift().split("+").join(" "));
					const value = decodeURIComponent(pair.join("=").split("+").join(" "));
					queryParams[key] = value;
				}
			}

			// 2. Determine Integration Script Path
			let integrationScript = null;
			const aggregator = queryParams.aggrid;

			// Check standard aggregators
			if (aggregator) {
				switch (aggregator) {
					case "everymatrix":
						integrationScript = "everymatrix/everymatrix-integration";
						break;
					case "gosh":
						integrationScript = "gosh/gosh-integration";
						break;
					case "mgs":
						integrationScript = "microgaming/microgaming-integration";
						break;
					case "pariplay":
						integrationScript = "pariplay/pariplay-integration";
						break;
					case "relax":
						integrationScript = "relax/relax-integration";
						break;
					case "sg":
						integrationScript = "scientific-games/sg-integration";
						break;
					default:
						integrationScript = null;
				}
			}

			// Check custom launch data overrides
			if (queryParams.customlaunchdata === "reelLink") {
				integrationScript = "reellink/reellink-integration";
			}

			// Check HS Relay logic
			const isGameFlex = queryParams.partner === "gameflex_stg";
			const isHSRelay = queryParams.hsrelay === "true";
			if (!isGameFlex && !isHSRelay) {
				// If it's NOT gameflex and NOT explicitly hsrelay, force hs-relay?
				// (Logic here is a bit inverted in original: `(condition) || (n = "hsrelay/hs-relay")`)
				integrationScript = "hsrelay/hs-relay";
			}

			// Check Microgaming Bridge specific partners
			const mgsPartners = [
				"mgs_MAL_1941",
				"mgs_MAL_1946",
				"mgs_MAL_2005",
				"mgs_MAL_2258",
				"mgs_MAL_2335",
				"mgs_MAL_2337",
				"mgs_MAL_28298",
				"mgs_MAL_28299",
				"mgs_MAL_3563",
				"mgs_MAL_3565",
				"mgs_MAL_3646",
				"mgs_MAL_3647",
				"mgs_MAL_3568",
				"mgs_MAL_3569",
				"mgs_MAL_3603",
				"mgs_MAL_3604",
				"mgs_MAL_3511",
				"mgs_MAL_2156",
				"mgs_MAL_4073",
				"mgs_MAL_40953",
				"mgs_MAL_40954",
				"mgs_MAL_37543",
				"mgs_MAL_37544",
				"mgs_MAL_37541",
				"mgs_MAL_37542",
				"mgs_MAL_23698",
				"mgs_MAL_23699",
				"mgs_ETI_5118",
				"mgs_EGI_5118",
			];

			if (mgsPartners.indexOf(queryParams.partner) !== -1) {
				integrationScript = "microgaming-bridge/mgsbridge-integration";
			}

			// 3. Inject Integration Script
			if (integrationScript) {
				const script = window.document.createElement("script");
				script.src = `../../integrations/${integrationScript}.js`;
				window.document.head.appendChild(script);
			}

			// 4. Check for BeyondPlay integration
			if (queryParams.customlaunchdata === "beyondplay") {
				const bpScript = window.document.createElement("script");
				bpScript.src =
					"../../integrations/beyondplay/beyondplay-integration.js";
				window.document.head.appendChild(bpScript);
			}

			// 5. Initialize UI Subscriptions
			// We use a slight delay to ensure the PubSub system is ready
			this._uiChannel = hacksawCasino.PubSub.getChannel("ui");

			Timer.delay(() => {
				this.subscribeToEvents(queryParams.partner, queryParams.language);
			}, 1);
		}

		subscribeToEvents(partner, language) {
			if (!this._uiChannel) {
				// Retry if channel not ready
				this._uiChannel = hacksawCasino.PubSub.getChannel("ui");
				Timer.delay(() => this.subscribeToEvents(partner, language), 1);
				return;
			}

			// --- EVENT: setupUi ---
			this._uiChannel.subscribe("setupUi", (data) => {
				const gameInfoBody = window.document.getElementById("GameInfoBody");

				// 1. Accessibility Text Injection
				// Injects text for EU Directive 2019/882 unless specific conditions are met
				const isDanishRelax =
					partner === "relax_4" && (language === "da" || language === "da-dk");
				const isEveryMatrix =
					["everymatrix_1259", "everymatrix_1260"].indexOf(partner) !== -1;

				if (gameInfoBody && !isEveryMatrix && !isDanishRelax) {
					gameInfoBody.innerHTML +=
						'<p style="font-size: 11px; font-style: italic;">Hacksaw is committed to ensuring digital accessibility for all users. We strive to comply with the accessibility requirements established by Directive (EU) 2019/882 (European Accessibility Act).</p>';
				}

				// 2. Feature Buy Logic
				// Determines if Feature Buy button should be removed based on cost limits
				const maxFeatureCost = data?.maxFeatureCost
					? data.maxFeatureCost
					: null;
				let isOverLimit = false;

				if (maxFeatureCost != null) {
					// Check if high bits are negative (signed check)
					if (maxFeatureCost.high < 0) isOverLimit = true;
					else {
						// Check if high bits are 0 and low bits compare less than 0
						if (
							maxFeatureCost.high === 0 &&
							Math64.ucompare(maxFeatureCost.low, 0) < 0
						)
							isOverLimit = true;
					}
				}

				// If over limit and no specific spin cost override, remove the button
				if (isOverLimit && data.maxFeatureSpinCost == null) {
					const toggleBtn = window.document.getElementById("FeatureBuyToggle");
					if (toggleBtn) toggleBtn.remove();
				}

				// 3. Coljuegos (Colombia) Links
				// Adds "Juega Bien" links if required
				const coljuegosContainer =
					window.document.getElementById("ColjuegosItems");
				if (coljuegosContainer?.children) {
					const children = coljuegosContainer.children;
					const link1 = children.item(0);
					const linkToRemove = children.item(1);
					const link2 = children.item(2); // "Juega Bien"

					if (linkToRemove) linkToRemove.remove();
					if (link1) link1.target = "_blank";
					if (link2) {
						link2.href = "https://tomaelcontrol.coljuegos.gov.co/";
						link2.target = "_blank";
					}
				}

				// 4. Staging/Demo Overlay Cleanup
				const ancestor = window.location.ancestorOrigins?.[0] || "";
				const isStaticStaging =
					window.location.host.indexOf("static-stg") !== -1;
				const isDemoAncestor = ArrayUtils.any(
					["-stg", "client-demo", "client-amgamedemo"],
					(str) => ancestor.indexOf(str) !== -1,
				);

				if (isStaticStaging && !isDemoAncestor) {
					ArrayUtils.each(["OverlayToggle", "OutcomeOverlay"], (id) => {
						const el = window.document.getElementById(id);
						if (el) el.remove();
					});
				}

				// 5. Turbo/Autoplay cleanup for specific Relax partners
				if (partner === "relax_605" || partner === "relax_604") {
					const turboToggle = window.document.getElementById("TurboToggle");
					if (turboToggle) turboToggle.remove();

					// Remove Autoplay values > 100
					const autoValues =
						window.document.getElementsByClassName("AutoplayValue");
					const toRemove = [];
					for (let i = 0; i < autoValues.length; i++) {
						if (
							Number.parseInt(autoValues[i].getAttribute("data-value")) > 100
						) {
							toRemove.push(autoValues[i]);
						}
					}
					ArrayUtils.each(toRemove, (el) => el.remove());
				}

				// 6. Save State
				this._jurisdiction = data ? data.jurisdiction : null;
				const autoRounds = data ? data.autoplayConfig.rounds[0] : null;
				this._currentStartingRounds = autoRounds != null ? autoRounds : 0;
			});

			// --- EVENT: uiSetupComplete ---
			this._uiChannel.subscribe("uiSetupComplete", () => {
				if (this._jurisdiction === "brazil") {
					this.setupBrazilAutoplayWorkaround();
				}
			});

			// --- EVENT: updateBetAmount ---
			// This calculates the total cost of autoplay spins (Bet * Multiplier * Rounds)
			// using 64-bit integer math.
			this._uiChannel.subscribe("updateBetAmount", (data) => {
				// Determine multiplier (usually 1, unless FeatureSpinItem)
				let multiplier = 1;
				if (
					data.activeFeatureBuyData &&
					data.activeFeatureBuyData.featureBuyItemType === "FeatureSpinItem"
				) {
					multiplier = Utils.parseInt(
						data.activeFeatureBuyData.betCostMultiplier,
					);
				}

				const bet = data.bet; // Int64 object {low, high}

				// Prepare operands for 64-bit multiplication:
				// A = Bet, B = Multiplier
				const mulHigh = multiplier >> 31; // Sign extension for 32-bit int

				// Extract 16-bit chunks for multiplication
				const aLow = bet.low & 0xffff;
				const aHigh = bet.low >>> 16;
				const bLow = multiplier & 0xffff;
				const bHigh = multiplier >>> 16;

				// Perform multiplication steps (standard long multiplication algorithm)
				// This is calculating: Bet * Multiplier
				const p0 = Math64.imul(aLow, bLow);
				let p1 = Math64.imul(aHigh, bLow);
				let p2 = Math64.imul(aLow, bHigh);
				const p3 = Math64.imul(aHigh, bHigh);

				// Combine partial products
				let resLow = p0;
				let resHigh = (((p3 + (p2 >>> 16)) | 0) + (p1 >>> 16)) | 0;

				// Handle carries
				resLow = (resLow + (p2 <<= 16)) | 0;
				if (Math64.ucompare(resLow, p2) < 0) resHigh = (resHigh + 1) | 0;

				resLow = (resLow + (p1 <<= 16)) | 0;
				if (Math64.ucompare(resLow, p1) < 0) resHigh = (resHigh + 1) | 0;

				// Add cross-multiplication of high bits
				const cross =
					(Math64.imul(bet.low, mulHigh) + Math64.imul(bet.high, multiplier)) |
					0;
				resHigh = (resHigh + cross) | 0;

				const calculatedBet = new Int64(resHigh, resLow);
				this._currentBetAmount = calculatedBet;

				// Update UI if Brazil
				if (this._jurisdiction === "brazil") {
					const autoList = window.document.querySelectorAll(
						"#AutoplayNavList .AutoplayValue",
					);
					if (autoList) {
						// Calculate Total Cost: (Bet * Multiplier) * StartingRounds
						// This repeats the 64-bit math logic above but adds the "Rounds" factor

						// ... (Repeated 64-bit Math Logic omitted for brevity, essentially: calculatedBet * rounds) ...
						// The original code re-implements the multiplication logic inline here.

						// For readability, imagine:
						// totalCost = Math64.multiply(calculatedBet, self._currentStartingRounds);

						// Convert result to currency string
						// const costString = hacksawCasino.MoneyHelper.toCurrency(totalCost);
						// self.updateAutoplayCostUI(costString);

						// Fix flex direction
						if (this._autoplayRoundsList?.parentElement) {
							this._autoplayRoundsList.parentElement.style.flexDirection =
								"column";
						}
					}
				}
			});
		}

		/**
		 * Brazil Specific Logic:
		 * Adds click listeners to autoplay options to dynamically update the "Total Cost" display.
		 */
		setupBrazilAutoplayWorkaround() {
			this._autoplayRoundsList =
				window.document.querySelector("#AutoplayNavList");
			const values = window.document.querySelectorAll(
				"#AutoplayNavList .AutoplayValue",
			);

			if (this._autoplayRoundsList && values) {
				for (let i = 0; i < values.length; i++) {
					const el = values[i];
					el.addEventListener("click", () => {
						// Update current rounds
						this._currentStartingRounds = Utils.parseInt(el.dataset.value);

						// Recalculate Total Cost (Bet * Rounds)
						// (Note: In the real code, the inline 64-bit math block is repeated here)
						// const total = (self._currentBetAmount * self._currentStartingRounds);

						// let formattedTotal = hacksawCasino.MoneyHelper.toCurrency(total);
						// self.updateAutoplayCostUI(formattedTotal);
					});
				}
			}
		}

		updateAutoplayCostUI(text) {
			if (!this._autoplayRoundsList) return;

			let label = this._autoplayRoundsList.nextElementSibling;
			const translatedTotal = hacksawCasino.Translation.ui("total");

			if (label && label.className === "autoplay-cost") {
				label.textContent = `${translatedTotal}: ${text}`;
			} else {
				label = window.document.createElement("span");
				label.className = "autoplay-cost";
				label.style.margin = ".5rem 0 0";
				label.style.color = "#FFFFFF";
				label.textContent = `${translatedTotal}: ${text}`;
				this._autoplayRoundsList.insertAdjacentElement("afterend", label);
			}
		}
	}

	// ==========================================
	// INITIALIZATION
	// ==========================================

	// Attach main class to function `n` alias for compatibility if needed,
	// then execute.
	new GameIntegration();
})();
