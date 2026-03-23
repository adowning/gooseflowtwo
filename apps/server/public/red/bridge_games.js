/**
 * IBridge v0.1.0
 *
 * IBridge is a simple library for cross-domain iframe communication.
 * It provides a simple event-based API for sending and receiving messages.
 *
 * Github: https://github.com/franleplant/ibridge
 *
 * MIT License
 *
 * Copyright (c) 2018 Fran Leplant
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
((global, factory) => {
	typeof exports === "object" && typeof module !== "undefined"
		? (module.exports = factory())
		: typeof define === "function" && define.amd
			? define(factory)
			: (global.ibridge = factory());
})(this, () => {
	function _classCallCheck(instance, Constructor) {
		if (!(instance instanceof Constructor)) {
			throw new TypeError("Cannot call a class as a function");
		}
	}

	function _defineProperties(target, props) {
		for (let i = 0; i < props.length; i++) {
			const descriptor = props[i];
			descriptor.enumerable = descriptor.enumerable || false;
			descriptor.configurable = true;
			if ("value" in descriptor) descriptor.writable = true;
			Object.defineProperty(target, descriptor.key, descriptor);
		}
	}

	function _createClass(Constructor, protoProps, staticProps) {
		if (protoProps) _defineProperties(Constructor.prototype, protoProps);
		if (staticProps) _defineProperties(Constructor, staticProps);
		return Constructor;
	}

	const Bus =
		/*#__PURE__*/
		(() => {
			function Bus(source, origin, target) {
				_classCallCheck(this, Bus);

				this.source = source;
				this.origin = origin;
				this.target = target;
				this.listeners = {};
				this.source.addEventListener("message", (e) => this.handleMessage(e));
			}

			_createClass(Bus, [
				{
					key: "on",
					value: function on(eventName, cb) {
						const listeners = this.listeners[eventName] || [];
						listeners.push(cb);
						this.listeners[eventName] = listeners;
					},
				},
				{
					key: "emit",
					value: function emit(eventName, data) {
						const payload = {
							eventName: eventName,
							data: data,
						};
						this.target.postMessage(payload, this.origin);
					},
				},
				{
					key: "handleMessage",
					value: function handleMessage(e) {
						if (this.origin !== "*" && e.origin !== this.origin) return;
						const payload = e.data;
						const eventName = payload.eventName;
						const data = payload.data;

						const listeners = this.listeners[eventName] || [];
						listeners.forEach((listener) => {
							try {
								listener(data);
							} catch (err) {
								console.error(
									"IBridge: error on event: ".concat(eventName, " listener"),
									err,
								);
							}
						});
					},
				},
			]);

			return Bus;
		})();

	const index = {
		getParentBus: function getParentBus(origin) {
			return new Bus(window, origin, window.parent);
		},
		getIframeBus: function getIframeBus(iframe, origin) {
			return new Bus(window, origin, iframe.contentWindow);
		},
	};

	return index;
});

/**
 * GameBridge v1.0.0
 *
 * This script provides a standardized communication layer for games running in an iframe,
 * using IBridge to communicate with the parent application.
 */
((window) => {
	console.log("here 2");
	if (!window.ibridge) {
		console.error("GameBridge Error: ibridge library is not loaded.");
		return;
	}

	// Use a wildcard origin for flexibility, but a specific origin is recommended for production
	const PARENT_ORIGIN = "*";
	const bus = window.ibridge.getParentBus(PARENT_ORIGIN);

	const GameBridge = {
		/**
		 * Registers a callback for a specific event from the parent application.
		 * @param {string} eventName - The name of the event to listen for.
		 * @param {function} callback - The function to call when the event is received.
		 */
		on: (eventName, callback) => {
			if (typeof eventName !== "string" || typeof callback !== "function") {
				console.error(
					"GameBridge.on: Invalid arguments. Expected (string, function).",
				);
				return;
			}
			bus.on(eventName, callback);
		},

		/**
		 * Emits an event to the parent application.
		 * @param {string} eventName - The name of the event to emit.
		 * @param {object} [data] - The payload to send with the event.
		 */
		emit: (eventName, data) => {
			if (typeof eventName !== "string") {
				console.error(
					"GameBridge.emit: Invalid event name. Expected a string.",
				);
				return;
			}
			bus.emit(eventName, data);
		},

		/**
		 * A special helper function to signal that the game loader is ready for configuration.
		 */
		loaderReady: function () {
			this.emit("LOADER_READY");
			console.log("[GameBridge] Emitted LOADER_READY");
		},

		/**
		 * A special helper function to signal that the game has finished loading and is visible.
		 */
		gameLoaded: function () {
			this.emit("GAME_LOADED");
			console.log("[GameBridge] Emitted GAME_LOADED");
		},

		/**
		 * A special helper function to signal that the game should be closed.
		 */
		exit: function () {
			this.emit("EXIT_GAME");
			console.log("[GameBridge] Emitted EXIT_GAME");
		},

		/**
		 * A special helper function to report a balance update.
		 * @param {number} newBalance - The new balance.
		 */
		updateBalance: function (newBalance) {
			this.emit("BALANCE_UPDATE", { newBalance: newBalance });
		},
	};

	// Expose the GameBridge to the global window object
	window.GameBridge = GameBridge;

	console.log("[GameBridge] Initialized and ready.");
})(window);
