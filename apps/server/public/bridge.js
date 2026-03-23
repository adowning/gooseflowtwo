(function webpackUniversalModuleDefinition(root, factory) {
	if (typeof exports === "object" && typeof module === "object")
		module.exports = factory();
	else if (typeof define === "function" && define.amd) define([], factory);
	else if (typeof exports === "object") exports.ibridge = factory();
	else root.ibridge = factory();
})(this, () => {
	return /******/ (() => {
		// webpackBootstrap
		/******/ const __webpack_modules__ = {
			/***/ "./node_modules/debug/src/browser.js" /*!*******************************************!*\
  !*** ./node_modules/debug/src/browser.js ***!
  \*******************************************/(
				module,
				exports,
				__webpack_require__,
			) {
				/* eslint-env browser */

				/**
				 * This is the web browser implementation of `debug()`.
				 */

				exports.formatArgs = formatArgs;
				exports.save = save;
				exports.load = load;
				exports.useColors = useColors;
				exports.storage = localstorage();
				exports.destroy = (() => {
					let warned = false;

					return () => {
						if (!warned) {
							warned = true;
							console.warn(
								"Instance method `debug.destroy()` is deprecated and no longer does anything. It will be removed in the next major version of `debug`.",
							);
						}
					};
				})();

				/**
				 * Colors.
				 */

				exports.colors = [
					"#0000CC",
					"#0000FF",
					"#0033CC",
					"#0033FF",
					"#0066CC",
					"#0066FF",
					"#0099CC",
					"#0099FF",
					"#00CC00",
					"#00CC33",
					"#00CC66",
					"#00CC99",
					"#00CCCC",
					"#00CCFF",
					"#3300CC",
					"#3300FF",
					"#3333CC",
					"#3333FF",
					"#3366CC",
					"#3366FF",
					"#3399CC",
					"#3399FF",
					"#33CC00",
					"#33CC33",
					"#33CC66",
					"#33CC99",
					"#33CCCC",
					"#33CCFF",
					"#6600CC",
					"#6600FF",
					"#6633CC",
					"#6633FF",
					"#66CC00",
					"#66CC33",
					"#9900CC",
					"#9900FF",
					"#9933CC",
					"#9933FF",
					"#99CC00",
					"#99CC33",
					"#CC0000",
					"#CC0033",
					"#CC0066",
					"#CC0099",
					"#CC00CC",
					"#CC00FF",
					"#CC3300",
					"#CC3333",
					"#CC3366",
					"#CC3399",
					"#CC33CC",
					"#CC33FF",
					"#CC6600",
					"#CC6633",
					"#CC9900",
					"#CC9933",
					"#CCCC00",
					"#CCCC33",
					"#FF0000",
					"#FF0033",
					"#FF0066",
					"#FF0099",
					"#FF00CC",
					"#FF00FF",
					"#FF3300",
					"#FF3333",
					"#FF3366",
					"#FF3399",
					"#FF33CC",
					"#FF33FF",
					"#FF6600",
					"#FF6633",
					"#FF9900",
					"#FF9933",
					"#FFCC00",
					"#FFCC33",
				];

				/**
				 * Currently only WebKit-based Web Inspectors, Firefox >= v31,
				 * and the Firebug extension (any Firefox version) are known
				 * to support "%c" CSS customizations.
				 *
				 * TODO: add a `localStorage` variable to explicitly enable/disable colors
				 */

				// eslint-disable-next-line complexity
				function useColors() {
					// NB: In an Electron preload script, document will be defined but not fully
					// initialized. Since we know we're in Chrome, we'll just detect this case
					// explicitly
					if (
						typeof window !== "undefined" &&
						window.process &&
						(window.process.type === "renderer" || window.process.__nwjs)
					) {
						return true;
					}

					// Internet Explorer and Edge do not support colors.
					if (
						typeof navigator !== "undefined" &&
						navigator.userAgent &&
						navigator.userAgent.toLowerCase().match(/(edge|trident)\/(\d+)/)
					) {
						return false;
					}

					let m;

					// Is webkit? http://stackoverflow.com/a/16459606/376773
					// document is undefined in react-native: https://github.com/facebook/react-native/pull/1632
					// eslint-disable-next-line no-return-assign
					return (
						(typeof document !== "undefined" &&
							document.documentElement &&
							document.documentElement.style &&
							document.documentElement.style.WebkitAppearance) ||
						// Is firebug? http://stackoverflow.com/a/398120/376773
						(typeof window !== "undefined" &&
							window.console &&
							(window.console.firebug ||
								(window.console.exception && window.console.table))) ||
						// Is firefox >= v31?
						// https://developer.mozilla.org/en-US/docs/Tools/Web_Console#Styling_messages
						(typeof navigator !== "undefined" &&
							navigator.userAgent &&
							(m = navigator.userAgent.toLowerCase().match(/firefox\/(\d+)/)) &&
							Number.parseInt(m[1], 10) >= 31) ||
						// Double check webkit in userAgent just in case we are in a worker
						(typeof navigator !== "undefined" &&
							navigator.userAgent &&
							navigator.userAgent.toLowerCase().match(/applewebkit\/(\d+)/))
					);
				}

				/**
				 * Colorize log arguments if enabled.
				 *
				 * @api public
				 */

				function formatArgs(args) {
					args[0] = `${
						(this.useColors ? "%c" : "") +
						this.namespace +
						(this.useColors ? " %c" : " ") +
						args[0] +
						(this.useColors ? "%c " : " ")
					}+${module.exports.humanize(this.diff)}`;

					if (!this.useColors) {
						return;
					}

					const c = `color: ${this.color}`;
					args.splice(1, 0, c, "color: inherit");

					// The final "%c" is somewhat tricky, because there could be other
					// arguments passed either before or after the %c, so we need to
					// figure out the correct index to insert the CSS into
					let index = 0;
					let lastC = 0;
					args[0].replace(/%[a-zA-Z%]/g, (match) => {
						if (match === "%%") {
							return;
						}
						index++;
						if (match === "%c") {
							// We only are interested in the *last* %c
							// (the user may have provided their own)
							lastC = index;
						}
					});

					args.splice(lastC, 0, c);
				}

				/**
				 * Invokes `console.debug()` when available.
				 * No-op when `console.debug` is not a "function".
				 * If `console.debug` is not available, falls back
				 * to `console.log`.
				 *
				 * @api public
				 */
				exports.log = console.debug || console.log || (() => {});

				/**
				 * Save `namespaces`.
				 *
				 * @param {String} namespaces
				 * @api private
				 */
				function save(namespaces) {
					try {
						if (namespaces) {
							exports.storage.setItem("debug", namespaces);
						} else {
							exports.storage.removeItem("debug");
						}
					} catch (error) {
						// Swallow
						// XXX (@Qix-) should we be logging these?
					}
				}

				/**
				 * Load `namespaces`.
				 *
				 * @return {String} returns the previously persisted debug modes
				 * @api private
				 */
				function load() {
					let r;
					try {
						r =
							exports.storage.getItem("debug") ||
							exports.storage.getItem("DEBUG");
					} catch (error) {
						// Swallow
						// XXX (@Qix-) should we be logging these?
					}

					// If debug isn't set in LS, and we're in Electron, try to load $DEBUG
					if (!r && typeof process !== "undefined" && "env" in process) {
						r = process.env.DEBUG;
					}

					return r;
				}

				/**
				 * Localstorage attempts to return the localstorage.
				 *
				 * This is necessary because safari throws
				 * when a user disables cookies/localstorage
				 * and you attempt to access it.
				 *
				 * @return {LocalStorage}
				 * @api private
				 */

				function localstorage() {
					try {
						// TVMLKit (Apple TV JS Runtime) does not have a window object, just localStorage in the global context
						// The Browser also has localStorage in the global context.
						return localStorage;
					} catch (error) {
						// Swallow
						// XXX (@Qix-) should we be logging these?
					}
				}

				module.exports = __webpack_require__(
					/*! ./common */ "./node_modules/debug/src/common.js",
				)(exports);

				const { formatters } = module.exports;

				/**
				 * Map %j to `JSON.stringify()`, since no Web Inspectors do that by default.
				 */

				formatters.j = (v) => {
					try {
						return JSON.stringify(v);
					} catch (error) {
						return `[UnexpectedJSONParseError]: ${error.message}`;
					}
				};

				/***/
			},

			/***/ "./node_modules/debug/src/common.js" /*!******************************************!*\
  !*** ./node_modules/debug/src/common.js ***!
  \******************************************/(
				module,
				__unused_webpack_exports,
				__webpack_require__,
			) {
				/**
				 * This is the common logic for both the Node.js and web browser
				 * implementations of `debug()`.
				 */

				function setup(env) {
					createDebug.debug = createDebug;
					createDebug.default = createDebug;
					createDebug.coerce = coerce;
					createDebug.disable = disable;
					createDebug.enable = enable;
					createDebug.enabled = enabled;
					createDebug.humanize = __webpack_require__(
						/*! ms */ "./node_modules/ms/index.js",
					);
					createDebug.destroy = destroy;

					Object.keys(env).forEach((key) => {
						createDebug[key] = env[key];
					});

					/**
					 * The currently active debug mode names, and names to skip.
					 */

					createDebug.names = [];
					createDebug.skips = [];

					/**
					 * Map of special "%n" handling functions, for the debug "format" argument.
					 *
					 * Valid key names are a single, lower or upper-case letter, i.e. "n" and "N".
					 */
					createDebug.formatters = {};

					/**
					 * Selects a color for a debug namespace
					 * @param {String} namespace The namespace string for the debug instance to be colored
					 * @return {Number|String} An ANSI color code for the given namespace
					 * @api private
					 */
					function selectColor(namespace) {
						let hash = 0;

						for (let i = 0; i < namespace.length; i++) {
							hash = (hash << 5) - hash + namespace.charCodeAt(i);
							hash |= 0; // Convert to 32bit integer
						}

						return createDebug.colors[
							Math.abs(hash) % createDebug.colors.length
						];
					}
					createDebug.selectColor = selectColor;

					/**
					 * Create a debugger with the given `namespace`.
					 *
					 * @param {String} namespace
					 * @return {Function}
					 * @api public
					 */
					function createDebug(namespace) {
						let prevTime;
						let enableOverride = null;
						let namespacesCache;
						let enabledCache;

						function debug(...args) {
							// Disabled?
							if (!debug.enabled) {
								return;
							}

							const self = debug;

							// Set `diff` timestamp
							const curr = Number(new Date());
							const ms = curr - (prevTime || curr);
							self.diff = ms;
							self.prev = prevTime;
							self.curr = curr;
							prevTime = curr;

							args[0] = createDebug.coerce(args[0]);

							if (typeof args[0] !== "string") {
								// Anything else let's inspect with %O
								args.unshift("%O");
							}

							// Apply any `formatters` transformations
							let index = 0;
							args[0] = args[0].replace(/%([a-zA-Z%])/g, (match, format) => {
								// If we encounter an escaped % then don't increase the array index
								if (match === "%%") {
									return "%";
								}
								index++;
								const formatter = createDebug.formatters[format];
								if (typeof formatter === "function") {
									const val = args[index];
									match = formatter.call(self, val);

									// Now we need to remove `args[index]` since it's inlined in the `format`
									args.splice(index, 1);
									index--;
								}
								return match;
							});

							// Apply env-specific formatting (colors, etc.)
							createDebug.formatArgs.call(self, args);

							const logFn = self.log || createDebug.log;
							logFn.apply(self, args);
						}

						debug.namespace = namespace;
						debug.useColors = createDebug.useColors();
						debug.color = createDebug.selectColor(namespace);
						debug.extend = extend;
						debug.destroy = createDebug.destroy; // XXX Temporary. Will be removed in the next major release.

						Object.defineProperty(debug, "enabled", {
							enumerable: true,
							configurable: false,
							get: () => {
								if (enableOverride !== null) {
									return enableOverride;
								}
								if (namespacesCache !== createDebug.namespaces) {
									namespacesCache = createDebug.namespaces;
									enabledCache = createDebug.enabled(namespace);
								}

								return enabledCache;
							},
							set: (v) => {
								enableOverride = v;
							},
						});

						// Env-specific initialization logic for debug instances
						if (typeof createDebug.init === "function") {
							createDebug.init(debug);
						}

						return debug;
					}

					function extend(namespace, delimiter) {
						const newDebug = createDebug(
							this.namespace +
								(typeof delimiter === "undefined" ? ":" : delimiter) +
								namespace,
						);
						newDebug.log = this.log;
						return newDebug;
					}

					/**
					 * Enables a debug mode by namespaces. This can include modes
					 * separated by a colon and wildcards.
					 *
					 * @param {String} namespaces
					 * @api public
					 */
					function enable(namespaces) {
						createDebug.save(namespaces);
						createDebug.namespaces = namespaces;

						createDebug.names = [];
						createDebug.skips = [];

						const split = (typeof namespaces === "string" ? namespaces : "")
							.trim()
							.replace(/\s+/g, ",")
							.split(",")
							.filter(Boolean);

						for (const ns of split) {
							if (ns[0] === "-") {
								createDebug.skips.push(ns.slice(1));
							} else {
								createDebug.names.push(ns);
							}
						}
					}

					/**
					 * Checks if the given string matches a namespace template, honoring
					 * asterisks as wildcards.
					 *
					 * @param {String} search
					 * @param {String} template
					 * @return {Boolean}
					 */
					function matchesTemplate(search, template) {
						let searchIndex = 0;
						let templateIndex = 0;
						let starIndex = -1;
						let matchIndex = 0;

						while (searchIndex < search.length) {
							if (
								templateIndex < template.length &&
								(template[templateIndex] === search[searchIndex] ||
									template[templateIndex] === "*")
							) {
								// Match character or proceed with wildcard
								if (template[templateIndex] === "*") {
									starIndex = templateIndex;
									matchIndex = searchIndex;
									templateIndex++; // Skip the '*'
								} else {
									searchIndex++;
									templateIndex++;
								}
							} else if (starIndex !== -1) {
								// eslint-disable-line no-negated-condition
								// Backtrack to the last '*' and try to match more characters
								templateIndex = starIndex + 1;
								matchIndex++;
								searchIndex = matchIndex;
							} else {
								return false; // No match
							}
						}

						// Handle trailing '*' in template
						while (
							templateIndex < template.length &&
							template[templateIndex] === "*"
						) {
							templateIndex++;
						}

						return templateIndex === template.length;
					}

					/**
					 * Disable debug output.
					 *
					 * @return {String} namespaces
					 * @api public
					 */
					function disable() {
						const namespaces = [
							...createDebug.names,
							...createDebug.skips.map((namespace) => `-${namespace}`),
						].join(",");
						createDebug.enable("");
						return namespaces;
					}

					/**
					 * Returns true if the given mode name is enabled, false otherwise.
					 *
					 * @param {String} name
					 * @return {Boolean}
					 * @api public
					 */
					function enabled(name) {
						for (const skip of createDebug.skips) {
							if (matchesTemplate(name, skip)) {
								return false;
							}
						}

						for (const ns of createDebug.names) {
							if (matchesTemplate(name, ns)) {
								return true;
							}
						}

						return false;
					}

					/**
					 * Coerce `val`.
					 *
					 * @param {Mixed} val
					 * @return {Mixed}
					 * @api private
					 */
					function coerce(val) {
						if (val instanceof Error) {
							return val.stack || val.message;
						}
						return val;
					}

					/**
					 * XXX DO NOT USE. This is a temporary stub function.
					 * XXX It WILL be removed in the next major release.
					 */
					function destroy() {
						console.warn(
							"Instance method `debug.destroy()` is deprecated and no longer does anything. It will be removed in the next major version of `debug`.",
						);
					}

					createDebug.enable(createDebug.load());

					return createDebug;
				}

				module.exports = setup;

				/***/
			},

			/***/ "./node_modules/emittery/index.js" /*!****************************************!*\
  !*** ./node_modules/emittery/index.js ***!
  \****************************************/(module) {
				const anyMap = new WeakMap();
				const eventsMap = new WeakMap();
				const producersMap = new WeakMap();
				const anyProducer = Symbol("anyProducer");
				const resolvedPromise = Promise.resolve();

				const listenerAdded = Symbol("listenerAdded");
				const listenerRemoved = Symbol("listenerRemoved");

				function assertEventName(eventName) {
					if (typeof eventName !== "string" && typeof eventName !== "symbol") {
						throw new TypeError("eventName must be a string or a symbol");
					}
				}

				function assertListener(listener) {
					if (typeof listener !== "function") {
						throw new TypeError("listener must be a function");
					}
				}

				function getListeners(instance, eventName) {
					const events = eventsMap.get(instance);
					if (!events.has(eventName)) {
						events.set(eventName, new Set());
					}

					return events.get(eventName);
				}

				function getEventProducers(instance, eventName) {
					const key =
						typeof eventName === "string" || typeof eventName === "symbol"
							? eventName
							: anyProducer;
					const producers = producersMap.get(instance);
					if (!producers.has(key)) {
						producers.set(key, new Set());
					}

					return producers.get(key);
				}

				function enqueueProducers(instance, eventName, eventData) {
					const producers = producersMap.get(instance);
					if (producers.has(eventName)) {
						for (const producer of producers.get(eventName)) {
							producer.enqueue(eventData);
						}
					}

					if (producers.has(anyProducer)) {
						const item = Promise.all([eventName, eventData]);
						for (const producer of producers.get(anyProducer)) {
							producer.enqueue(item);
						}
					}
				}

				function iterator(instance, eventNames) {
					eventNames = Array.isArray(eventNames) ? eventNames : [eventNames];

					let isFinished = false;
					let flush = () => {};
					let queue = [];

					const producer = {
						enqueue(item) {
							queue.push(item);
							flush();
						},
						finish() {
							isFinished = true;
							flush();
						},
					};

					for (const eventName of eventNames) {
						getEventProducers(instance, eventName).add(producer);
					}

					return {
						async next() {
							if (!queue) {
								return { done: true };
							}

							if (queue.length === 0) {
								if (isFinished) {
									queue = undefined;
									return this.next();
								}

								await new Promise((resolve) => {
									flush = resolve;
								});

								return this.next();
							}

							return {
								done: false,
								value: await queue.shift(),
							};
						},

						async return(value) {
							queue = undefined;

							for (const eventName of eventNames) {
								getEventProducers(instance, eventName).delete(producer);
							}

							flush();

							return arguments.length > 0
								? { done: true, value: await value }
								: { done: true };
						},

						[Symbol.asyncIterator]() {
							return this;
						},
					};
				}

				function defaultMethodNamesOrAssert(methodNames) {
					if (methodNames === undefined) {
						return allEmitteryMethods;
					}

					if (!Array.isArray(methodNames)) {
						throw new TypeError("`methodNames` must be an array of strings");
					}

					for (const methodName of methodNames) {
						if (!allEmitteryMethods.includes(methodName)) {
							if (typeof methodName !== "string") {
								throw new TypeError("`methodNames` element must be a string");
							}

							throw new Error(`${methodName} is not Emittery method`);
						}
					}

					return methodNames;
				}

				const isListenerSymbol = (symbol) =>
					symbol === listenerAdded || symbol === listenerRemoved;

				class Emittery {
					static mixin(emitteryPropertyName, methodNames) {
						methodNames = defaultMethodNamesOrAssert(methodNames);
						return (target) => {
							if (typeof target !== "function") {
								throw new TypeError("`target` must be function");
							}

							for (const methodName of methodNames) {
								if (target.prototype[methodName] !== undefined) {
									throw new Error(
										`The property \`${methodName}\` already exists on \`target\``,
									);
								}
							}

							function getEmitteryProperty() {
								Object.defineProperty(this, emitteryPropertyName, {
									enumerable: false,
									value: new Emittery(),
								});
								return this[emitteryPropertyName];
							}

							Object.defineProperty(target.prototype, emitteryPropertyName, {
								enumerable: false,
								get: getEmitteryProperty,
							});

							const emitteryMethodCaller = (methodName) =>
								function (...args) {
									return this[emitteryPropertyName][methodName](...args);
								};

							for (const methodName of methodNames) {
								Object.defineProperty(target.prototype, methodName, {
									enumerable: false,
									value: emitteryMethodCaller(methodName),
								});
							}

							return target;
						};
					}

					constructor() {
						anyMap.set(this, new Set());
						eventsMap.set(this, new Map());
						producersMap.set(this, new Map());
					}

					on(eventNames, listener) {
						assertListener(listener);

						eventNames = Array.isArray(eventNames) ? eventNames : [eventNames];
						for (const eventName of eventNames) {
							assertEventName(eventName);
							getListeners(this, eventName).add(listener);

							if (!isListenerSymbol(eventName)) {
								this.emit(listenerAdded, { eventName, listener });
							}
						}

						return this.off.bind(this, eventNames, listener);
					}

					off(eventNames, listener) {
						assertListener(listener);

						eventNames = Array.isArray(eventNames) ? eventNames : [eventNames];
						for (const eventName of eventNames) {
							assertEventName(eventName);
							getListeners(this, eventName).delete(listener);

							if (!isListenerSymbol(eventName)) {
								this.emit(listenerRemoved, { eventName, listener });
							}
						}
					}

					once(eventNames) {
						return new Promise((resolve) => {
							const off = this.on(eventNames, (data) => {
								off();
								resolve(data);
							});
						});
					}

					events(eventNames) {
						eventNames = Array.isArray(eventNames) ? eventNames : [eventNames];
						for (const eventName of eventNames) {
							assertEventName(eventName);
						}

						return iterator(this, eventNames);
					}

					async emit(eventName, eventData) {
						assertEventName(eventName);

						enqueueProducers(this, eventName, eventData);

						const listeners = getListeners(this, eventName);
						const anyListeners = anyMap.get(this);
						const staticListeners = [...listeners];
						const staticAnyListeners = isListenerSymbol(eventName)
							? []
							: [...anyListeners];

						await resolvedPromise;
						await Promise.all([
							...staticListeners.map(async (listener) => {
								if (listeners.has(listener)) {
									return listener(eventData);
								}
							}),
							...staticAnyListeners.map(async (listener) => {
								if (anyListeners.has(listener)) {
									return listener(eventName, eventData);
								}
							}),
						]);
					}

					async emitSerial(eventName, eventData) {
						assertEventName(eventName);

						const listeners = getListeners(this, eventName);
						const anyListeners = anyMap.get(this);
						const staticListeners = [...listeners];
						const staticAnyListeners = [...anyListeners];

						await resolvedPromise;
						/* eslint-disable no-await-in-loop */
						for (const listener of staticListeners) {
							if (listeners.has(listener)) {
								await listener(eventData);
							}
						}

						for (const listener of staticAnyListeners) {
							if (anyListeners.has(listener)) {
								await listener(eventName, eventData);
							}
						}
						/* eslint-enable no-await-in-loop */
					}

					onAny(listener) {
						assertListener(listener);
						anyMap.get(this).add(listener);
						this.emit(listenerAdded, { listener });
						return this.offAny.bind(this, listener);
					}

					anyEvent() {
						return iterator(this);
					}

					offAny(listener) {
						assertListener(listener);
						this.emit(listenerRemoved, { listener });
						anyMap.get(this).delete(listener);
					}

					clearListeners(eventNames) {
						eventNames = Array.isArray(eventNames) ? eventNames : [eventNames];

						for (const eventName of eventNames) {
							if (
								typeof eventName === "string" ||
								typeof eventName === "symbol"
							) {
								getListeners(this, eventName).clear();

								const producers = getEventProducers(this, eventName);

								for (const producer of producers) {
									producer.finish();
								}

								producers.clear();
							} else {
								anyMap.get(this).clear();

								for (const listeners of eventsMap.get(this).values()) {
									listeners.clear();
								}

								for (const producers of producersMap.get(this).values()) {
									for (const producer of producers) {
										producer.finish();
									}

									producers.clear();
								}
							}
						}
					}

					listenerCount(eventNames) {
						eventNames = Array.isArray(eventNames) ? eventNames : [eventNames];
						let count = 0;

						for (const eventName of eventNames) {
							if (typeof eventName === "string") {
								count +=
									anyMap.get(this).size +
									getListeners(this, eventName).size +
									getEventProducers(this, eventName).size +
									getEventProducers(this).size;
								continue;
							}

							if (typeof eventName !== "undefined") {
								assertEventName(eventName);
							}

							count += anyMap.get(this).size;

							for (const value of eventsMap.get(this).values()) {
								count += value.size;
							}

							for (const value of producersMap.get(this).values()) {
								count += value.size;
							}
						}

						return count;
					}

					bindMethods(target, methodNames) {
						if (typeof target !== "object" || target === null) {
							throw new TypeError("`target` must be an object");
						}

						methodNames = defaultMethodNamesOrAssert(methodNames);

						for (const methodName of methodNames) {
							if (target[methodName] !== undefined) {
								throw new Error(
									`The property \`${methodName}\` already exists on \`target\``,
								);
							}

							Object.defineProperty(target, methodName, {
								enumerable: false,
								value: this[methodName].bind(this),
							});
						}
					}
				}

				const allEmitteryMethods = Object.getOwnPropertyNames(
					Emittery.prototype,
				).filter((v) => v !== "constructor");

				// Subclass used to encourage TS users to type their events.
				Emittery.Typed = class extends Emittery {};
				Object.defineProperty(Emittery.Typed, "Typed", {
					enumerable: false,
					value: undefined,
				});

				Object.defineProperty(Emittery, "listenerAdded", {
					value: listenerAdded,
					writable: false,
					enumerable: true,
					configurable: false,
				});
				Object.defineProperty(Emittery, "listenerRemoved", {
					value: listenerRemoved,
					writable: false,
					enumerable: true,
					configurable: false,
				});

				module.exports = Emittery;

				/***/
			},

			/***/ "./node_modules/lodash.get/index.js" /*!******************************************!*\
  !*** ./node_modules/lodash.get/index.js ***!
  \******************************************/(
				module,
				__unused_webpack_exports,
				__webpack_require__,
			) {
				/**
				 * lodash (Custom Build) <https://lodash.com/>
				 * Build: `lodash modularize exports="npm" -o ./`
				 * Copyright jQuery Foundation and other contributors <https://jquery.org/>
				 * Released under MIT license <https://lodash.com/license>
				 * Based on Underscore.js 1.8.3 <http://underscorejs.org/LICENSE>
				 * Copyright Jeremy Ashkenas, DocumentCloud and Investigative Reporters & Editors
				 */

				/** Used as the `TypeError` message for "Functions" methods. */
				const FUNC_ERROR_TEXT = "Expected a function";

				/** Used to stand-in for `undefined` hash values. */
				const HASH_UNDEFINED = "__lodash_hash_undefined__";

				/** Used as references for various `Number` constants. */
				const INFINITY = 1 / 0;

				/** `Object#toString` result references. */
				const funcTag = "[object Function]";
				const genTag = "[object GeneratorFunction]";
				const symbolTag = "[object Symbol]";

				/** Used to match property names within property paths. */
				const reIsDeepProp = /\.|\[(?:[^[\]]*|(["'])(?:(?!\1)[^\\]|\\.)*?\1)\]/;
				const reIsPlainProp = /^\w*$/;
				const reLeadingDot = /^\./;
				const rePropName =
					/[^.[\]]+|\[(?:(-?\d+(?:\.\d+)?)|(["'])((?:(?!\2)[^\\]|\\.)*?)\2)\]|(?=(?:\.|\[\])(?:\.|\[\]|$))/g;

				/**
				 * Used to match `RegExp`
				 * [syntax characters](http://ecma-international.org/ecma-262/7.0/#sec-patterns).
				 */
				const reRegExpChar = /[\\^$.*+?()[\]{}|]/g;

				/** Used to match backslashes in property paths. */
				const reEscapeChar = /\\(\\)?/g;

				/** Used to detect host constructors (Safari). */
				const reIsHostCtor = /^\[object .+?Constructor\]$/;

				/** Detect free variable `global` from Node.js. */
				const freeGlobal =
					typeof __webpack_require__.g === "object" &&
					__webpack_require__.g &&
					__webpack_require__.g.Object === Object &&
					__webpack_require__.g;

				/** Detect free variable `self`. */
				const freeSelf =
					typeof self === "object" && self && self.Object === Object && self;

				/** Used as a reference to the global object. */
				const root = freeGlobal || freeSelf || Function("return this")();

				/**
				 * Gets the value at `key` of `object`.
				 *
				 * @private
				 * @param {Object} [object] The object to query.
				 * @param {string} key The key of the property to get.
				 * @returns {*} Returns the property value.
				 */
				function getValue(object, key) {
					return object == null ? undefined : object[key];
				}

				/**
				 * Checks if `value` is a host object in IE < 9.
				 *
				 * @private
				 * @param {*} value The value to check.
				 * @returns {boolean} Returns `true` if `value` is a host object, else `false`.
				 */
				function isHostObject(value) {
					// Many host objects are `Object` objects that can coerce to strings
					// despite having improperly defined `toString` methods.
					let result = false;
					if (value != null && typeof value.toString !== "function") {
						try {
							result = !!`${value}`;
						} catch (e) {}
					}
					return result;
				}

				/** Used for built-in method references. */
				const arrayProto = Array.prototype;
				const funcProto = Function.prototype;
				const objectProto = Object.prototype;

				/** Used to detect overreaching core-js shims. */
				const coreJsData = root["__core-js_shared__"];

				/** Used to detect methods masquerading as native. */
				const maskSrcKey = (() => {
					const uid = /[^.]+$/.exec(coreJsData?.keys?.IE_PROTO || "");
					return uid ? `Symbol(src)_1.${uid}` : "";
				})();

				/** Used to resolve the decompiled source of functions. */
				const funcToString = funcProto.toString;

				/** Used to check objects for own properties. */
				const hasOwnProperty = objectProto.hasOwnProperty;

				/**
				 * Used to resolve the
				 * [`toStringTag`](http://ecma-international.org/ecma-262/7.0/#sec-object.prototype.tostring)
				 * of values.
				 */
				const objectToString = objectProto.toString;

				/** Used to detect if a method is native. */
				const reIsNative = RegExp(
					`^${funcToString
						.call(hasOwnProperty)
						.replace(reRegExpChar, "\\$&")
						.replace(
							/hasOwnProperty|(function).*?(?=\\\()| for .+?(?=\\\])/g,
							"$1.*?",
						)}$`,
				);

				/** Built-in value references. */
				const Symbol = root.Symbol;
				const splice = arrayProto.splice;

				/* Built-in method references that are verified to be native. */
				const Map = getNative(root, "Map");
				const nativeCreate = getNative(Object, "create");

				/** Used to convert symbols to primitives and strings. */
				const symbolProto = Symbol ? Symbol.prototype : undefined;
				const symbolToString = symbolProto ? symbolProto.toString : undefined;

				/**
				 * Creates a hash object.
				 *
				 * @private
				 * @constructor
				 * @param {Array} [entries] The key-value pairs to cache.
				 */
				function Hash(entries) {
					let index = -1;
					const length = entries ? entries.length : 0;

					this.clear();
					while (++index < length) {
						const entry = entries[index];
						this.set(entry[0], entry[1]);
					}
				}

				/**
				 * Removes all key-value entries from the hash.
				 *
				 * @private
				 * @name clear
				 * @memberOf Hash
				 */
				function hashClear() {
					this.__data__ = nativeCreate ? nativeCreate(null) : {};
				}

				/**
				 * Removes `key` and its value from the hash.
				 *
				 * @private
				 * @name delete
				 * @memberOf Hash
				 * @param {Object} hash The hash to modify.
				 * @param {string} key The key of the value to remove.
				 * @returns {boolean} Returns `true` if the entry was removed, else `false`.
				 */
				function hashDelete(key) {
					return this.has(key) && delete this.__data__[key];
				}

				/**
				 * Gets the hash value for `key`.
				 *
				 * @private
				 * @name get
				 * @memberOf Hash
				 * @param {string} key The key of the value to get.
				 * @returns {*} Returns the entry value.
				 */
				function hashGet(key) {
					const data = this.__data__;
					if (nativeCreate) {
						const result = data[key];
						return result === HASH_UNDEFINED ? undefined : result;
					}
					return hasOwnProperty.call(data, key) ? data[key] : undefined;
				}

				/**
				 * Checks if a hash value for `key` exists.
				 *
				 * @private
				 * @name has
				 * @memberOf Hash
				 * @param {string} key The key of the entry to check.
				 * @returns {boolean} Returns `true` if an entry for `key` exists, else `false`.
				 */
				function hashHas(key) {
					const data = this.__data__;
					return nativeCreate
						? data[key] !== undefined
						: hasOwnProperty.call(data, key);
				}

				/**
				 * Sets the hash `key` to `value`.
				 *
				 * @private
				 * @name set
				 * @memberOf Hash
				 * @param {string} key The key of the value to set.
				 * @param {*} value The value to set.
				 * @returns {Object} Returns the hash instance.
				 */
				function hashSet(key, value) {
					const data = this.__data__;
					data[key] =
						nativeCreate && value === undefined ? HASH_UNDEFINED : value;
					return this;
				}

				// Add methods to `Hash`.
				Hash.prototype.clear = hashClear;
				Hash.prototype.delete = hashDelete;
				Hash.prototype.get = hashGet;
				Hash.prototype.has = hashHas;
				Hash.prototype.set = hashSet;

				/**
				 * Creates an list cache object.
				 *
				 * @private
				 * @constructor
				 * @param {Array} [entries] The key-value pairs to cache.
				 */
				function ListCache(entries) {
					let index = -1;
					const length = entries ? entries.length : 0;

					this.clear();
					while (++index < length) {
						const entry = entries[index];
						this.set(entry[0], entry[1]);
					}
				}

				/**
				 * Removes all key-value entries from the list cache.
				 *
				 * @private
				 * @name clear
				 * @memberOf ListCache
				 */
				function listCacheClear() {
					this.__data__ = [];
				}

				/**
				 * Removes `key` and its value from the list cache.
				 *
				 * @private
				 * @name delete
				 * @memberOf ListCache
				 * @param {string} key The key of the value to remove.
				 * @returns {boolean} Returns `true` if the entry was removed, else `false`.
				 */
				function listCacheDelete(key) {
					const data = this.__data__;
					const index = assocIndexOf(data, key);

					if (index < 0) {
						return false;
					}
					const lastIndex = data.length - 1;
					if (index === lastIndex) {
						data.pop();
					} else {
						splice.call(data, index, 1);
					}
					return true;
				}

				/**
				 * Gets the list cache value for `key`.
				 *
				 * @private
				 * @name get
				 * @memberOf ListCache
				 * @param {string} key The key of the value to get.
				 * @returns {*} Returns the entry value.
				 */
				function listCacheGet(key) {
					const data = this.__data__;
					const index = assocIndexOf(data, key);

					return index < 0 ? undefined : data[index][1];
				}

				/**
				 * Checks if a list cache value for `key` exists.
				 *
				 * @private
				 * @name has
				 * @memberOf ListCache
				 * @param {string} key The key of the entry to check.
				 * @returns {boolean} Returns `true` if an entry for `key` exists, else `false`.
				 */
				function listCacheHas(key) {
					return assocIndexOf(this.__data__, key) > -1;
				}

				/**
				 * Sets the list cache `key` to `value`.
				 *
				 * @private
				 * @name set
				 * @memberOf ListCache
				 * @param {string} key The key of the value to set.
				 * @param {*} value The value to set.
				 * @returns {Object} Returns the list cache instance.
				 */
				function listCacheSet(key, value) {
					const data = this.__data__;
					const index = assocIndexOf(data, key);

					if (index < 0) {
						data.push([key, value]);
					} else {
						data[index][1] = value;
					}
					return this;
				}

				// Add methods to `ListCache`.
				ListCache.prototype.clear = listCacheClear;
				ListCache.prototype.delete = listCacheDelete;
				ListCache.prototype.get = listCacheGet;
				ListCache.prototype.has = listCacheHas;
				ListCache.prototype.set = listCacheSet;

				/**
				 * Creates a map cache object to store key-value pairs.
				 *
				 * @private
				 * @constructor
				 * @param {Array} [entries] The key-value pairs to cache.
				 */
				function MapCache(entries) {
					let index = -1;
					const length = entries ? entries.length : 0;

					this.clear();
					while (++index < length) {
						const entry = entries[index];
						this.set(entry[0], entry[1]);
					}
				}

				/**
				 * Removes all key-value entries from the map.
				 *
				 * @private
				 * @name clear
				 * @memberOf MapCache
				 */
				function mapCacheClear() {
					this.__data__ = {
						hash: new Hash(),
						map: new (Map || ListCache)(),
						string: new Hash(),
					};
				}

				/**
				 * Removes `key` and its value from the map.
				 *
				 * @private
				 * @name delete
				 * @memberOf MapCache
				 * @param {string} key The key of the value to remove.
				 * @returns {boolean} Returns `true` if the entry was removed, else `false`.
				 */
				function mapCacheDelete(key) {
					return getMapData(this, key).delete(key);
				}

				/**
				 * Gets the map value for `key`.
				 *
				 * @private
				 * @name get
				 * @memberOf MapCache
				 * @param {string} key The key of the value to get.
				 * @returns {*} Returns the entry value.
				 */
				function mapCacheGet(key) {
					return getMapData(this, key).get(key);
				}

				/**
				 * Checks if a map value for `key` exists.
				 *
				 * @private
				 * @name has
				 * @memberOf MapCache
				 * @param {string} key The key of the entry to check.
				 * @returns {boolean} Returns `true` if an entry for `key` exists, else `false`.
				 */
				function mapCacheHas(key) {
					return getMapData(this, key).has(key);
				}

				/**
				 * Sets the map `key` to `value`.
				 *
				 * @private
				 * @name set
				 * @memberOf MapCache
				 * @param {string} key The key of the value to set.
				 * @param {*} value The value to set.
				 * @returns {Object} Returns the map cache instance.
				 */
				function mapCacheSet(key, value) {
					getMapData(this, key).set(key, value);
					return this;
				}

				// Add methods to `MapCache`.
				MapCache.prototype.clear = mapCacheClear;
				MapCache.prototype.delete = mapCacheDelete;
				MapCache.prototype.get = mapCacheGet;
				MapCache.prototype.has = mapCacheHas;
				MapCache.prototype.set = mapCacheSet;

				/**
				 * Gets the index at which the `key` is found in `array` of key-value pairs.
				 *
				 * @private
				 * @param {Array} array The array to inspect.
				 * @param {*} key The key to search for.
				 * @returns {number} Returns the index of the matched value, else `-1`.
				 */
				function assocIndexOf(array, key) {
					let length = array.length;
					while (length--) {
						if (eq(array[length][0], key)) {
							return length;
						}
					}
					return -1;
				}

				/**
				 * The base implementation of `_.get` without support for default values.
				 *
				 * @private
				 * @param {Object} object The object to query.
				 * @param {Array|string} path The path of the property to get.
				 * @returns {*} Returns the resolved value.
				 */
				function baseGet(object, path) {
					path = isKey(path, object) ? [path] : castPath(path);

					let index = 0;
					const length = path.length;

					while (object != null && index < length) {
						object = object[toKey(path[index++])];
					}
					return index && index === length ? object : undefined;
				}

				/**
				 * The base implementation of `_.isNative` without bad shim checks.
				 *
				 * @private
				 * @param {*} value The value to check.
				 * @returns {boolean} Returns `true` if `value` is a native function,
				 *  else `false`.
				 */
				function baseIsNative(value) {
					if (!isObject(value) || isMasked(value)) {
						return false;
					}
					const pattern =
						isFunction(value) || isHostObject(value)
							? reIsNative
							: reIsHostCtor;
					return pattern.test(toSource(value));
				}

				/**
				 * The base implementation of `_.toString` which doesn't convert nullish
				 * values to empty strings.
				 *
				 * @private
				 * @param {*} value The value to process.
				 * @returns {string} Returns the string.
				 */
				function baseToString(value) {
					// Exit early for strings to avoid a performance hit in some environments.
					if (typeof value === "string") {
						return value;
					}
					if (isSymbol(value)) {
						return symbolToString ? symbolToString.call(value) : "";
					}
					const result = `${value}`;
					return result === "0" && 1 / value === -INFINITY ? "-0" : result;
				}

				/**
				 * Casts `value` to a path array if it's not one.
				 *
				 * @private
				 * @param {*} value The value to inspect.
				 * @returns {Array} Returns the cast property path array.
				 */
				function castPath(value) {
					return isArray(value) ? value : stringToPath(value);
				}

				/**
				 * Gets the data for `map`.
				 *
				 * @private
				 * @param {Object} map The map to query.
				 * @param {string} key The reference key.
				 * @returns {*} Returns the map data.
				 */
				function getMapData(map, key) {
					const data = map.__data__;
					return isKeyable(key)
						? data[typeof key === "string" ? "string" : "hash"]
						: data.map;
				}

				/**
				 * Gets the native function at `key` of `object`.
				 *
				 * @private
				 * @param {Object} object The object to query.
				 * @param {string} key The key of the method to get.
				 * @returns {*} Returns the function if it's native, else `undefined`.
				 */
				function getNative(object, key) {
					const value = getValue(object, key);
					return baseIsNative(value) ? value : undefined;
				}

				/**
				 * Checks if `value` is a property name and not a property path.
				 *
				 * @private
				 * @param {*} value The value to check.
				 * @param {Object} [object] The object to query keys on.
				 * @returns {boolean} Returns `true` if `value` is a property name, else `false`.
				 */
				function isKey(value, object) {
					if (isArray(value)) {
						return false;
					}
					const type = typeof value;
					if (
						type === "number" ||
						type === "symbol" ||
						type === "boolean" ||
						value == null ||
						isSymbol(value)
					) {
						return true;
					}
					return (
						reIsPlainProp.test(value) ||
						!reIsDeepProp.test(value) ||
						(object != null && value in Object(object))
					);
				}

				/**
				 * Checks if `value` is suitable for use as unique object key.
				 *
				 * @private
				 * @param {*} value The value to check.
				 * @returns {boolean} Returns `true` if `value` is suitable, else `false`.
				 */
				function isKeyable(value) {
					const type = typeof value;
					return type === "string" ||
						type === "number" ||
						type === "symbol" ||
						type === "boolean"
						? value !== "__proto__"
						: value === null;
				}

				/**
				 * Checks if `func` has its source masked.
				 *
				 * @private
				 * @param {Function} func The function to check.
				 * @returns {boolean} Returns `true` if `func` is masked, else `false`.
				 */
				function isMasked(func) {
					return !!maskSrcKey && maskSrcKey in func;
				}

				/**
				 * Converts `string` to a property path array.
				 *
				 * @private
				 * @param {string} string The string to convert.
				 * @returns {Array} Returns the property path array.
				 */
				const stringToPath = memoize((string) => {
					string = toString(string);

					const result = [];
					if (reLeadingDot.test(string)) {
						result.push("");
					}
					string.replace(rePropName, (match, number, quote, string) => {
						result.push(
							quote ? string.replace(reEscapeChar, "$1") : number || match,
						);
					});
					return result;
				});

				/**
				 * Converts `value` to a string key if it's not a string or symbol.
				 *
				 * @private
				 * @param {*} value The value to inspect.
				 * @returns {string|symbol} Returns the key.
				 */
				function toKey(value) {
					if (typeof value === "string" || isSymbol(value)) {
						return value;
					}
					const result = `${value}`;
					return result === "0" && 1 / value === -INFINITY ? "-0" : result;
				}

				/**
				 * Converts `func` to its source code.
				 *
				 * @private
				 * @param {Function} func The function to process.
				 * @returns {string} Returns the source code.
				 */
				function toSource(func) {
					if (func != null) {
						try {
							return funcToString.call(func);
						} catch (e) {}
						try {
							return `${func}`;
						} catch (e) {}
					}
					return "";
				}

				/**
				 * Creates a function that memoizes the result of `func`. If `resolver` is
				 * provided, it determines the cache key for storing the result based on the
				 * arguments provided to the memoized function. By default, the first argument
				 * provided to the memoized function is used as the map cache key. The `func`
				 * is invoked with the `this` binding of the memoized function.
				 *
				 * **Note:** The cache is exposed as the `cache` property on the memoized
				 * function. Its creation may be customized by replacing the `_.memoize.Cache`
				 * constructor with one whose instances implement the
				 * [`Map`](http://ecma-international.org/ecma-262/7.0/#sec-properties-of-the-map-prototype-object)
				 * method interface of `delete`, `get`, `has`, and `set`.
				 *
				 * @static
				 * @memberOf _
				 * @since 0.1.0
				 * @category Function
				 * @param {Function} func The function to have its output memoized.
				 * @param {Function} [resolver] The function to resolve the cache key.
				 * @returns {Function} Returns the new memoized function.
				 * @example
				 *
				 * var object = { 'a': 1, 'b': 2 };
				 * var other = { 'c': 3, 'd': 4 };
				 *
				 * var values = _.memoize(_.values);
				 * values(object);
				 * // => [1, 2]
				 *
				 * values(other);
				 * // => [3, 4]
				 *
				 * object.a = 2;
				 * values(object);
				 * // => [1, 2]
				 *
				 * // Modify the result cache.
				 * values.cache.set(object, ['a', 'b']);
				 * values(object);
				 * // => ['a', 'b']
				 *
				 * // Replace `_.memoize.Cache`.
				 * _.memoize.Cache = WeakMap;
				 */
				function memoize(func, resolver) {
					if (
						typeof func !== "function" ||
						(resolver && typeof resolver !== "function")
					) {
						throw new TypeError(FUNC_ERROR_TEXT);
					}
					const memoized = function () {
						const args = arguments;
						const key = resolver ? resolver.apply(this, args) : args[0];
						const cache = memoized.cache;

						if (cache.has(key)) {
							return cache.get(key);
						}
						const result = func.apply(this, args);
						memoized.cache = cache.set(key, result);
						return result;
					};
					memoized.cache = new (memoize.Cache || MapCache)();
					return memoized;
				}

				// Assign cache to `_.memoize`.
				memoize.Cache = MapCache;

				/**
				 * Performs a
				 * [`SameValueZero`](http://ecma-international.org/ecma-262/7.0/#sec-samevaluezero)
				 * comparison between two values to determine if they are equivalent.
				 *
				 * @static
				 * @memberOf _
				 * @since 4.0.0
				 * @category Lang
				 * @param {*} value The value to compare.
				 * @param {*} other The other value to compare.
				 * @returns {boolean} Returns `true` if the values are equivalent, else `false`.
				 * @example
				 *
				 * var object = { 'a': 1 };
				 * var other = { 'a': 1 };
				 *
				 * _.eq(object, object);
				 * // => true
				 *
				 * _.eq(object, other);
				 * // => false
				 *
				 * _.eq('a', 'a');
				 * // => true
				 *
				 * _.eq('a', Object('a'));
				 * // => false
				 *
				 * _.eq(NaN, NaN);
				 * // => true
				 */
				function eq(value, other) {
					return value === other || (value !== value && other !== other);
				}

				/**
				 * Checks if `value` is classified as an `Array` object.
				 *
				 * @static
				 * @memberOf _
				 * @since 0.1.0
				 * @category Lang
				 * @param {*} value The value to check.
				 * @returns {boolean} Returns `true` if `value` is an array, else `false`.
				 * @example
				 *
				 * _.isArray([1, 2, 3]);
				 * // => true
				 *
				 * _.isArray(document.body.children);
				 * // => false
				 *
				 * _.isArray('abc');
				 * // => false
				 *
				 * _.isArray(_.noop);
				 * // => false
				 */
				const isArray = Array.isArray;

				/**
				 * Checks if `value` is classified as a `Function` object.
				 *
				 * @static
				 * @memberOf _
				 * @since 0.1.0
				 * @category Lang
				 * @param {*} value The value to check.
				 * @returns {boolean} Returns `true` if `value` is a function, else `false`.
				 * @example
				 *
				 * _.isFunction(_);
				 * // => true
				 *
				 * _.isFunction(/abc/);
				 * // => false
				 */
				function isFunction(value) {
					// The use of `Object#toString` avoids issues with the `typeof` operator
					// in Safari 8-9 which returns 'object' for typed array and other constructors.
					const tag = isObject(value) ? objectToString.call(value) : "";
					return tag === funcTag || tag === genTag;
				}

				/**
				 * Checks if `value` is the
				 * [language type](http://www.ecma-international.org/ecma-262/7.0/#sec-ecmascript-language-types)
				 * of `Object`. (e.g. arrays, functions, objects, regexes, `new Number(0)`, and `new String('')`)
				 *
				 * @static
				 * @memberOf _
				 * @since 0.1.0
				 * @category Lang
				 * @param {*} value The value to check.
				 * @returns {boolean} Returns `true` if `value` is an object, else `false`.
				 * @example
				 *
				 * _.isObject({});
				 * // => true
				 *
				 * _.isObject([1, 2, 3]);
				 * // => true
				 *
				 * _.isObject(_.noop);
				 * // => true
				 *
				 * _.isObject(null);
				 * // => false
				 */
				function isObject(value) {
					const type = typeof value;
					return !!value && (type === "object" || type === "function");
				}

				/**
				 * Checks if `value` is object-like. A value is object-like if it's not `null`
				 * and has a `typeof` result of "object".
				 *
				 * @static
				 * @memberOf _
				 * @since 4.0.0
				 * @category Lang
				 * @param {*} value The value to check.
				 * @returns {boolean} Returns `true` if `value` is object-like, else `false`.
				 * @example
				 *
				 * _.isObjectLike({});
				 * // => true
				 *
				 * _.isObjectLike([1, 2, 3]);
				 * // => true
				 *
				 * _.isObjectLike(_.noop);
				 * // => false
				 *
				 * _.isObjectLike(null);
				 * // => false
				 */
				function isObjectLike(value) {
					return !!value && typeof value === "object";
				}

				/**
				 * Checks if `value` is classified as a `Symbol` primitive or object.
				 *
				 * @static
				 * @memberOf _
				 * @since 4.0.0
				 * @category Lang
				 * @param {*} value The value to check.
				 * @returns {boolean} Returns `true` if `value` is a symbol, else `false`.
				 * @example
				 *
				 * _.isSymbol(Symbol.iterator);
				 * // => true
				 *
				 * _.isSymbol('abc');
				 * // => false
				 */
				function isSymbol(value) {
					return (
						typeof value === "symbol" ||
						(isObjectLike(value) && objectToString.call(value) === symbolTag)
					);
				}

				/**
				 * Converts `value` to a string. An empty string is returned for `null`
				 * and `undefined` values. The sign of `-0` is preserved.
				 *
				 * @static
				 * @memberOf _
				 * @since 4.0.0
				 * @category Lang
				 * @param {*} value The value to process.
				 * @returns {string} Returns the string.
				 * @example
				 *
				 * _.toString(null);
				 * // => ''
				 *
				 * _.toString(-0);
				 * // => '-0'
				 *
				 * _.toString([1, 2, 3]);
				 * // => '1,2,3'
				 */
				function toString(value) {
					return value == null ? "" : baseToString(value);
				}

				/**
				 * Gets the value at `path` of `object`. If the resolved value is
				 * `undefined`, the `defaultValue` is returned in its place.
				 *
				 * @static
				 * @memberOf _
				 * @since 3.7.0
				 * @category Object
				 * @param {Object} object The object to query.
				 * @param {Array|string} path The path of the property to get.
				 * @param {*} [defaultValue] The value returned for `undefined` resolved values.
				 * @returns {*} Returns the resolved value.
				 * @example
				 *
				 * var object = { 'a': [{ 'b': { 'c': 3 } }] };
				 *
				 * _.get(object, 'a[0].b.c');
				 * // => 3
				 *
				 * _.get(object, ['a', '0', 'b', 'c']);
				 * // => 3
				 *
				 * _.get(object, 'a.b.c', 'default');
				 * // => 'default'
				 */
				function get(object, path, defaultValue) {
					const result = object == null ? undefined : baseGet(object, path);
					return result === undefined ? defaultValue : result;
				}

				module.exports = get;

				/***/
			},

			/***/ "./node_modules/ms/index.js" /*!**********************************!*\
  !*** ./node_modules/ms/index.js ***!
  \**********************************/(module) {
				/**
				 * Helpers.
				 */

				const s = 1000;
				const m = s * 60;
				const h = m * 60;
				const d = h * 24;
				const w = d * 7;
				const y = d * 365.25;

				/**
				 * Parse or format the given `val`.
				 *
				 * Options:
				 *
				 *  - `long` verbose formatting [false]
				 *
				 * @param {String|Number} val
				 * @param {Object} [options]
				 * @throws {Error} throw an error if val is not a non-empty string or a number
				 * @return {String|Number}
				 * @api public
				 */

				module.exports = (val, options) => {
					options = options || {};
					const type = typeof val;
					if (type === "string" && val.length > 0) {
						return parse(val);
					}
					if (type === "number" && Number.isFinite(val)) {
						return options.long ? fmtLong(val) : fmtShort(val);
					}
					throw new Error(
						`val is not a non-empty string or a valid number. val=${JSON.stringify(val)}`,
					);
				};

				/**
				 * Parse the given `str` and return milliseconds.
				 *
				 * @param {String} str
				 * @return {Number}
				 * @api private
				 */

				function parse(str) {
					str = String(str);
					if (str.length > 100) {
						return;
					}
					const match =
						/^(-?(?:\d+)?\.?\d+) *(milliseconds?|msecs?|ms|seconds?|secs?|s|minutes?|mins?|m|hours?|hrs?|h|days?|d|weeks?|w|years?|yrs?|y)?$/i.exec(
							str,
						);
					if (!match) {
						return;
					}
					const n = Number.parseFloat(match[1]);
					const type = (match[2] || "ms").toLowerCase();
					switch (type) {
						case "years":
						case "year":
						case "yrs":
						case "yr":
						case "y":
							return n * y;
						case "weeks":
						case "week":
						case "w":
							return n * w;
						case "days":
						case "day":
						case "d":
							return n * d;
						case "hours":
						case "hour":
						case "hrs":
						case "hr":
						case "h":
							return n * h;
						case "minutes":
						case "minute":
						case "mins":
						case "min":
						case "m":
							return n * m;
						case "seconds":
						case "second":
						case "secs":
						case "sec":
						case "s":
							return n * s;
						case "milliseconds":
						case "millisecond":
						case "msecs":
						case "msec":
						case "ms":
							return n;
						default:
							return undefined;
					}
				}

				/**
				 * Short format for `ms`.
				 *
				 * @param {Number} ms
				 * @return {String}
				 * @api private
				 */

				function fmtShort(ms) {
					const msAbs = Math.abs(ms);
					if (msAbs >= d) {
						return `${Math.round(ms / d)}d`;
					}
					if (msAbs >= h) {
						return `${Math.round(ms / h)}h`;
					}
					if (msAbs >= m) {
						return `${Math.round(ms / m)}m`;
					}
					if (msAbs >= s) {
						return `${Math.round(ms / s)}s`;
					}
					return `${ms}ms`;
				}

				/**
				 * Long format for `ms`.
				 *
				 * @param {Number} ms
				 * @return {String}
				 * @api private
				 */

				function fmtLong(ms) {
					const msAbs = Math.abs(ms);
					if (msAbs >= d) {
						return plural(ms, msAbs, d, "day");
					}
					if (msAbs >= h) {
						return plural(ms, msAbs, h, "hour");
					}
					if (msAbs >= m) {
						return plural(ms, msAbs, m, "minute");
					}
					if (msAbs >= s) {
						return plural(ms, msAbs, s, "second");
					}
					return `${ms} ms`;
				}

				/**
				 * Pluralization helper.
				 */

				function plural(ms, msAbs, n, name) {
					const isPlural = msAbs >= n * 1.5;
					return `${Math.round(ms / n)} ${name}${isPlural ? "s" : ""}`;
				}

				/***/
			},

			/***/ "./node_modules/regenerator-runtime/runtime.js" /*!*****************************************************!*\
  !*** ./node_modules/regenerator-runtime/runtime.js ***!
  \*****************************************************/(module) {
				/**
				 * Copyright (c) 2014-present, Facebook, Inc.
				 *
				 * This source code is licensed under the MIT license found in the
				 * LICENSE file in the root directory of this source tree.
				 */

				const runtime = ((exports) => {
					const Op = Object.prototype;
					const hasOwn = Op.hasOwnProperty;
					const defineProperty =
						Object.defineProperty ||
						((obj, key, desc) => {
							obj[key] = desc.value;
						});
					let undefined; // More compressible than void 0.
					const $Symbol = typeof Symbol === "function" ? Symbol : {};
					const iteratorSymbol = $Symbol.iterator || "@@iterator";
					const asyncIteratorSymbol =
						$Symbol.asyncIterator || "@@asyncIterator";
					const toStringTagSymbol = $Symbol.toStringTag || "@@toStringTag";

					function define(obj, key, value) {
						Object.defineProperty(obj, key, {
							value: value,
							enumerable: true,
							configurable: true,
							writable: true,
						});
						return obj[key];
					}
					try {
						// IE 8 has a broken Object.defineProperty that only works on DOM objects.
						define({}, "");
					} catch (err) {
						define = (obj, key, value) => (obj[key] = value);
					}

					function wrap(innerFn, outerFn, self, tryLocsList) {
						// If outerFn provided and outerFn.prototype is a Generator, then outerFn.prototype instanceof Generator.
						const protoGenerator =
							outerFn && outerFn.prototype instanceof Generator
								? outerFn
								: Generator;
						const generator = Object.create(protoGenerator.prototype);
						const context = new Context(tryLocsList || []);

						// The ._invoke method unifies the implementations of the .next,
						// .throw, and .return methods.
						defineProperty(generator, "_invoke", {
							value: makeInvokeMethod(innerFn, self, context),
						});

						return generator;
					}
					exports.wrap = wrap;

					// Try/catch helper to minimize deoptimizations. Returns a completion
					// record like context.tryEntries[i].completion. This interface could
					// have been (and was previously) designed to take a closure to be
					// invoked without arguments, but in all the cases we care about we
					// already have an existing method we want to call, so there's no need
					// to create a new function object. We can even get away with assuming
					// the method takes exactly one argument, since that happens to be true
					// in every case, so we don't have to touch the arguments object. The
					// only additional allocation required is the completion record, which
					// has a stable shape and so hopefully should be cheap to allocate.
					function tryCatch(fn, obj, arg) {
						try {
							return { type: "normal", arg: fn.call(obj, arg) };
						} catch (err) {
							return { type: "throw", arg: err };
						}
					}

					const GenStateSuspendedStart = "suspendedStart";
					const GenStateSuspendedYield = "suspendedYield";
					const GenStateExecuting = "executing";
					const GenStateCompleted = "completed";

					// Returning this object from the innerFn has the same effect as
					// breaking out of the dispatch switch statement.
					const ContinueSentinel = {};

					// Dummy constructor functions that we use as the .constructor and
					// .constructor.prototype properties for functions that return Generator
					// objects. For full spec compliance, you may wish to configure your
					// minifier not to mangle the names of these two functions.
					function Generator() {}
					function GeneratorFunction() {}
					function GeneratorFunctionPrototype() {}

					// This is a polyfill for %IteratorPrototype% for environments that
					// don't natively support it.
					let IteratorPrototype = {};
					define(IteratorPrototype, iteratorSymbol, function () {
						return this;
					});

					const getProto = Object.getPrototypeOf;
					const NativeIteratorPrototype = getProto?.(getProto(values([])));
					if (
						NativeIteratorPrototype &&
						NativeIteratorPrototype !== Op &&
						hasOwn.call(NativeIteratorPrototype, iteratorSymbol)
					) {
						// This environment has a native %IteratorPrototype%; use it instead
						// of the polyfill.
						IteratorPrototype = NativeIteratorPrototype;
					}

					const Gp =
						(GeneratorFunctionPrototype.prototype =
						Generator.prototype =
							Object.create(IteratorPrototype));
					GeneratorFunction.prototype = GeneratorFunctionPrototype;
					defineProperty(Gp, "constructor", {
						value: GeneratorFunctionPrototype,
						configurable: true,
					});
					defineProperty(GeneratorFunctionPrototype, "constructor", {
						value: GeneratorFunction,
						configurable: true,
					});
					GeneratorFunction.displayName = define(
						GeneratorFunctionPrototype,
						toStringTagSymbol,
						"GeneratorFunction",
					);

					// Helper for defining the .next, .throw, and .return methods of the
					// Iterator interface in terms of a single ._invoke method.
					function defineIteratorMethods(prototype) {
						["next", "throw", "return"].forEach((method) => {
							define(prototype, method, function (arg) {
								return this._invoke(method, arg);
							});
						});
					}

					exports.isGeneratorFunction = (genFun) => {
						const ctor = typeof genFun === "function" && genFun.constructor;
						return ctor
							? ctor === GeneratorFunction ||
									// For the native GeneratorFunction constructor, the best we can
									// do is to check its .name property.
									(ctor.displayName || ctor.name) === "GeneratorFunction"
							: false;
					};

					exports.mark = (genFun) => {
						if (Object.setPrototypeOf) {
							Object.setPrototypeOf(genFun, GeneratorFunctionPrototype);
						} else {
							genFun.__proto__ = GeneratorFunctionPrototype;
							define(genFun, toStringTagSymbol, "GeneratorFunction");
						}
						genFun.prototype = Object.create(Gp);
						return genFun;
					};

					// Within the body of any async function, `await x` is transformed to
					// `yield regeneratorRuntime.awrap(x)`, so that the runtime can test
					// `hasOwn.call(value, "__await")` to determine if the yielded value is
					// meant to be awaited.
					exports.awrap = (arg) => ({ __await: arg });

					function AsyncIterator(generator, PromiseImpl) {
						function invoke(method, arg, resolve, reject) {
							const record = tryCatch(generator[method], generator, arg);
							if (record.type === "throw") {
								reject(record.arg);
							} else {
								const result = record.arg;
								const value = result.value;
								if (
									value &&
									typeof value === "object" &&
									hasOwn.call(value, "__await")
								) {
									return PromiseImpl.resolve(value.__await).then(
										(value) => {
											invoke("next", value, resolve, reject);
										},
										(err) => {
											invoke("throw", err, resolve, reject);
										},
									);
								}

								return PromiseImpl.resolve(value).then(
									(unwrapped) => {
										// When a yielded Promise is resolved, its final value becomes
										// the .value of the Promise<{value,done}> result for the
										// current iteration.
										result.value = unwrapped;
										resolve(result);
									},
									(error) => {
										// If a rejected Promise was yielded, throw the rejection back
										// into the async generator function so it can be handled there.
										return invoke("throw", error, resolve, reject);
									},
								);
							}
						}

						let previousPromise;

						function enqueue(method, arg) {
							function callInvokeWithMethodAndArg() {
								return new PromiseImpl((resolve, reject) => {
									invoke(method, arg, resolve, reject);
								});
							}

							return (previousPromise =
								// If enqueue has been called before, then we want to wait until
								// all previous Promises have been resolved before calling invoke,
								// so that results are always delivered in the correct order. If
								// enqueue has not been called before, then it is important to
								// call invoke immediately, without waiting on a callback to fire,
								// so that the async generator function has the opportunity to do
								// any necessary setup in a predictable way. This predictability
								// is why the Promise constructor synchronously invokes its
								// executor callback, and why async functions synchronously
								// execute code before the first await. Since we implement simple
								// async functions in terms of async generators, it is especially
								// important to get this right, even though it requires care.
								previousPromise
									? previousPromise.then(
											callInvokeWithMethodAndArg,
											// Avoid propagating failures to Promises returned by later
											// invocations of the iterator.
											callInvokeWithMethodAndArg,
										)
									: callInvokeWithMethodAndArg());
						}

						// Define the unified helper method that is used to implement .next,
						// .throw, and .return (see defineIteratorMethods).
						defineProperty(this, "_invoke", { value: enqueue });
					}

					defineIteratorMethods(AsyncIterator.prototype);
					define(AsyncIterator.prototype, asyncIteratorSymbol, function () {
						return this;
					});
					exports.AsyncIterator = AsyncIterator;

					// Note that simple async functions are implemented on top of
					// AsyncIterator objects; they just return a Promise for the value of
					// the final result produced by the iterator.
					exports.async = (
						innerFn,
						outerFn,
						self,
						tryLocsList,
						PromiseImpl,
					) => {
						if (PromiseImpl === void 0) PromiseImpl = Promise;

						const iter = new AsyncIterator(
							wrap(innerFn, outerFn, self, tryLocsList),
							PromiseImpl,
						);

						return exports.isGeneratorFunction(outerFn)
							? iter // If outerFn is a generator, return the full iterator.
							: iter
									.next()
									.then((result) => (result.done ? result.value : iter.next()));
					};

					function makeInvokeMethod(innerFn, self, context) {
						let state = GenStateSuspendedStart;

						return function invoke(method, arg) {
							if (state === GenStateExecuting) {
								throw new Error("Generator is already running");
							}

							if (state === GenStateCompleted) {
								if (method === "throw") {
									throw arg;
								}

								// Be forgiving, per 25.3.3.3.3 of the spec:
								// https://people.mozilla.org/~jorendorff/es6-draft.html#sec-generatorresume
								return doneResult();
							}

							context.method = method;
							context.arg = arg;

							while (true) {
								const delegate = context.delegate;
								if (delegate) {
									const delegateResult = maybeInvokeDelegate(delegate, context);
									if (delegateResult) {
										if (delegateResult === ContinueSentinel) continue;
										return delegateResult;
									}
								}

								if (context.method === "next") {
									// Setting context._sent for legacy support of Babel's
									// function.sent implementation.
									context.sent = context._sent = context.arg;
								} else if (context.method === "throw") {
									if (state === GenStateSuspendedStart) {
										state = GenStateCompleted;
										throw context.arg;
									}

									context.dispatchException(context.arg);
								} else if (context.method === "return") {
									context.abrupt("return", context.arg);
								}

								state = GenStateExecuting;

								const record = tryCatch(innerFn, self, context);
								if (record.type === "normal") {
									// If an exception is thrown from innerFn, we leave state ===
									// GenStateExecuting and loop back for another invocation.
									state = context.done
										? GenStateCompleted
										: GenStateSuspendedYield;

									if (record.arg === ContinueSentinel) {
										continue;
									}

									return {
										value: record.arg,
										done: context.done,
									};
								}
								if (record.type === "throw") {
									state = GenStateCompleted;
									// Dispatch the exception by looping back around to the
									// context.dispatchException(context.arg) call above.
									context.method = "throw";
									context.arg = record.arg;
								}
							}
						};
					}

					// Call delegate.iterator[context.method](context.arg) and handle the
					// result, either by returning a { value, done } result from the
					// delegate iterator, or by modifying context.method and context.arg,
					// setting context.delegate to null, and returning the ContinueSentinel.
					function maybeInvokeDelegate(delegate, context) {
						const methodName = context.method;
						const method = delegate.iterator[methodName];
						if (method === undefined) {
							// A .throw or .return when the delegate iterator has no .throw
							// method, or a missing .next mehtod, always terminate the
							// yield* loop.
							context.delegate = null;

							// Note: ["return"] must be used for ES3 parsing compatibility.
							if (methodName === "throw" && delegate.iterator.return) {
								// If the delegate iterator has a return method, give it a
								// chance to clean up.
								context.method = "return";
								context.arg = undefined;
								maybeInvokeDelegate(delegate, context);

								if (context.method === "throw") {
									// If maybeInvokeDelegate(context) changed context.method from
									// "return" to "throw", let that override the TypeError below.
									return ContinueSentinel;
								}
							}
							if (methodName !== "return") {
								context.method = "throw";
								context.arg = new TypeError(
									`The iterator does not provide a '${methodName}' method`,
								);
							}

							return ContinueSentinel;
						}

						const record = tryCatch(method, delegate.iterator, context.arg);

						if (record.type === "throw") {
							context.method = "throw";
							context.arg = record.arg;
							context.delegate = null;
							return ContinueSentinel;
						}

						const info = record.arg;

						if (!info) {
							context.method = "throw";
							context.arg = new TypeError("iterator result is not an object");
							context.delegate = null;
							return ContinueSentinel;
						}

						if (info.done) {
							// Assign the result of the finished delegate to the temporary
							// variable specified by delegate.resultName (see delegateYield).
							context[delegate.resultName] = info.value;

							// Resume execution at the desired location (see delegateYield).
							context.next = delegate.nextLoc;

							// If context.method was "throw" but the delegate handled the
							// exception, let the outer generator proceed normally. If
							// context.method was "next", forget context.arg since it has been
							// "consumed" by the delegate iterator. If context.method was
							// "return", allow the original .return call to continue in the
							// outer generator.
							if (context.method !== "return") {
								context.method = "next";
								context.arg = undefined;
							}
						} else {
							// Re-yield the result returned by the delegate method.
							return info;
						}

						// The delegate iterator is finished, so forget it and continue with
						// the outer generator.
						context.delegate = null;
						return ContinueSentinel;
					}

					// Define Generator.prototype.{next,throw,return} in terms of the
					// unified ._invoke helper method.
					defineIteratorMethods(Gp);

					define(Gp, toStringTagSymbol, "Generator");

					// A Generator should always return itself as the iterator object when the
					// @@iterator function is called on it. Some browsers' implementations of the
					// iterator prototype chain incorrectly implement this, causing the Generator
					// object to not be returned from this call. This ensures that doesn't happen.
					// See https://github.com/facebook/regenerator/issues/274 for more details.
					define(Gp, iteratorSymbol, function () {
						return this;
					});

					define(Gp, "toString", () => "[object Generator]");

					function pushTryEntry(locs) {
						const entry = { tryLoc: locs[0] };

						if (1 in locs) {
							entry.catchLoc = locs[1];
						}

						if (2 in locs) {
							entry.finallyLoc = locs[2];
							entry.afterLoc = locs[3];
						}

						this.tryEntries.push(entry);
					}

					function resetTryEntry(entry) {
						const record = entry.completion || {};
						record.type = "normal";
						record.arg = undefined;
						entry.completion = record;
					}

					function Context(tryLocsList) {
						// The root entry object (effectively a try statement without a catch
						// or a finally block) gives us a place to store values thrown from
						// locations where there is no enclosing try statement.
						this.tryEntries = [{ tryLoc: "root" }];
						tryLocsList.forEach(pushTryEntry, this);
						this.reset(true);
					}

					exports.keys = (val) => {
						const object = Object(val);
						const keys = [];
						for (const key in object) {
							keys.push(key);
						}
						keys.reverse();

						// Rather than returning an object with a next method, we keep
						// things simple and return the next function itself.
						return function next() {
							while (keys.length) {
								const key = keys.pop();
								if (key in object) {
									next.value = key;
									next.done = false;
									return next;
								}
							}

							// To avoid creating an additional object, we just hang the .value
							// and .done properties off the next function object itself. This
							// also ensures that the minifier will not anonymize the function.
							next.done = true;
							return next;
						};
					};

					function values(iterable) {
						if (iterable) {
							const iteratorMethod = iterable[iteratorSymbol];
							if (iteratorMethod) {
								return iteratorMethod.call(iterable);
							}

							if (typeof iterable.next === "function") {
								return iterable;
							}

							if (!Number.isNaN(iterable.length)) {
								let i = -1;
								const next = function next() {
									while (++i < iterable.length) {
										if (hasOwn.call(iterable, i)) {
											next.value = iterable[i];
											next.done = false;
											return next;
										}
									}

									next.value = undefined;
									next.done = true;

									return next;
								};

								return (next.next = next);
							}
						}

						// Return an iterator with no values.
						return { next: doneResult };
					}
					exports.values = values;

					function doneResult() {
						return { value: undefined, done: true };
					}

					Context.prototype = {
						constructor: Context,

						reset: function (skipTempReset) {
							this.prev = 0;
							this.next = 0;
							// Resetting context._sent for legacy support of Babel's
							// function.sent implementation.
							this.sent = this._sent = undefined;
							this.done = false;
							this.delegate = null;

							this.method = "next";
							this.arg = undefined;

							this.tryEntries.forEach(resetTryEntry);

							if (!skipTempReset) {
								for (const name in this) {
									// Not sure about the optimal order of these conditions:
									if (
										name.charAt(0) === "t" &&
										hasOwn.call(this, name) &&
										!Number.isNaN(+name.slice(1))
									) {
										this[name] = undefined;
									}
								}
							}
						},

						stop: function () {
							this.done = true;

							const rootEntry = this.tryEntries[0];
							const rootRecord = rootEntry.completion;
							if (rootRecord.type === "throw") {
								throw rootRecord.arg;
							}

							return this.rval;
						},

						dispatchException: function (exception) {
							if (this.done) {
								throw exception;
							}

							const context = this;
							function handle(loc, caught) {
								record.type = "throw";
								record.arg = exception;
								context.next = loc;

								if (caught) {
									// If the dispatched exception was caught by a catch block,
									// then let that catch block handle the exception normally.
									context.method = "next";
									context.arg = undefined;
								}

								return !!caught;
							}

							for (let i = this.tryEntries.length - 1; i >= 0; --i) {
								const entry = this.tryEntries[i];
								const record = entry.completion;

								if (entry.tryLoc === "root") {
									// Exception thrown outside of any try block that could handle
									// it, so set the completion value of the entire function to
									// throw the exception.
									return handle("end");
								}

								if (entry.tryLoc <= this.prev) {
									const hasCatch = hasOwn.call(entry, "catchLoc");
									const hasFinally = hasOwn.call(entry, "finallyLoc");

									if (hasCatch && hasFinally) {
										if (this.prev < entry.catchLoc) {
											return handle(entry.catchLoc, true);
										}
										if (this.prev < entry.finallyLoc) {
											return handle(entry.finallyLoc);
										}
									} else if (hasCatch) {
										if (this.prev < entry.catchLoc) {
											return handle(entry.catchLoc, true);
										}
									} else if (hasFinally) {
										if (this.prev < entry.finallyLoc) {
											return handle(entry.finallyLoc);
										}
									} else {
										throw new Error("try statement without catch or finally");
									}
								}
							}
						},

						abrupt: function (type, arg) {
							for (let i = this.tryEntries.length - 1; i >= 0; --i) {
								const entry = this.tryEntries[i];
								if (
									entry.tryLoc <= this.prev &&
									hasOwn.call(entry, "finallyLoc") &&
									this.prev < entry.finallyLoc
								) {
									const finallyEntry = entry;
									break;
								}
							}

							if (
								finallyEntry &&
								(type === "break" || type === "continue") &&
								finallyEntry.tryLoc <= arg &&
								arg <= finallyEntry.finallyLoc
							) {
								// Ignore the finally entry if control is not jumping to a
								// location outside the try/catch block.
								finallyEntry = null;
							}

							const record = finallyEntry ? finallyEntry.completion : {};
							record.type = type;
							record.arg = arg;

							if (finallyEntry) {
								this.method = "next";
								this.next = finallyEntry.finallyLoc;
								return ContinueSentinel;
							}

							return this.complete(record);
						},

						complete: function (record, afterLoc) {
							if (record.type === "throw") {
								throw record.arg;
							}

							if (record.type === "break" || record.type === "continue") {
								this.next = record.arg;
							} else if (record.type === "return") {
								this.rval = this.arg = record.arg;
								this.method = "return";
								this.next = "end";
							} else if (record.type === "normal" && afterLoc) {
								this.next = afterLoc;
							}

							return ContinueSentinel;
						},

						finish: function (finallyLoc) {
							for (let i = this.tryEntries.length - 1; i >= 0; --i) {
								const entry = this.tryEntries[i];
								if (entry.finallyLoc === finallyLoc) {
									this.complete(entry.completion, entry.afterLoc);
									resetTryEntry(entry);
									return ContinueSentinel;
								}
							}
						},

						catch: function (tryLoc) {
							for (let i = this.tryEntries.length - 1; i >= 0; --i) {
								const entry = this.tryEntries[i];
								if (entry.tryLoc === tryLoc) {
									const record = entry.completion;
									if (record.type === "throw") {
										const thrown = record.arg;
										resetTryEntry(entry);
									}
									return thrown;
								}
							}

							// The context.catch method must only be called with a location
							// argument that corresponds to a known catch block.
							throw new Error("illegal catch attempt");
						},

						delegateYield: function (iterable, resultName, nextLoc) {
							this.delegate = {
								iterator: values(iterable),
								resultName: resultName,
								nextLoc: nextLoc,
							};

							if (this.method === "next") {
								// Deliberately forget the last sent value so that we don't
								// accidentally pass it on to the delegate.
								this.arg = undefined;
							}

							return ContinueSentinel;
						},
					};

					// Regardless of whether this script is executing as a CommonJS module
					// or not, return the runtime object so that we can declare the variable
					// regeneratorRuntime in the outer scope, which allows this module to be
					// injected easily by `bin/regenerator --include-runtime script.js`.
					return exports;
				})(
					// If this script is executing as a CommonJS module, use module.exports
					// as the regeneratorRuntime namespace. Otherwise create a new empty
					// object. Either way, the resulting object will be used to initialize
					// the regeneratorRuntime variable at the top of this file.
					true ? module.exports : 0,
				);

				try {
					regeneratorRuntime = runtime;
				} catch (accidentalStrictMode) {
					// This module should not be running in strict mode, so the above
					// assignment should always work unless something is misconfigured. Just
					// in case runtime.js accidentally runs in strict mode, in modern engines
					// we can explicitly access globalThis. In older engines we can escape
					// strict mode using a global Function call. This could conceivably fail
					// if a Content Security Policy forbids using Function, but in that case
					// the proper solution is to fix the accidental strict mode problem. If
					// you've misconfigured your bundler to force strict mode and applied a
					// CSP to forbid Function, and you're not willing to fix either of those
					// problems, please detail your unique predicament in a GitHub issue.
					if (typeof globalThis === "object") {
						globalThis.regeneratorRuntime = runtime;
					} else {
						Function("r", "regeneratorRuntime = r")(runtime);
					}
				}

				/***/
			},

			/***/ "./node_modules/uuid/dist/esm-browser/regex.js" /*!*****************************************************!*\
  !*** ./node_modules/uuid/dist/esm-browser/regex.js ***!
  \*****************************************************/(
				__unused_webpack_module,
				__webpack_exports__,
				__webpack_require__,
			) {
				__webpack_require__.r(__webpack_exports__);
				/* harmony export */ __webpack_require__.d(__webpack_exports__, {
					/* harmony export */ default: () => __WEBPACK_DEFAULT_EXPORT__,
					/* harmony export */
				});
				/* harmony default export */ const __WEBPACK_DEFAULT_EXPORT__ =
					/^(?:[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}|00000000-0000-0000-0000-000000000000)$/i;

				/***/
			},

			/***/ "./node_modules/uuid/dist/esm-browser/rng.js" /*!***************************************************!*\
  !*** ./node_modules/uuid/dist/esm-browser/rng.js ***!
  \***************************************************/(
				__unused_webpack_module,
				__webpack_exports__,
				__webpack_require__,
			) {
				__webpack_require__.r(__webpack_exports__);
				/* harmony export */ __webpack_require__.d(__webpack_exports__, {
					/* harmony export */ default: () => /* binding */ rng,
					/* harmony export */
				});
				// Unique ID creation requires a high quality random # generator. In the browser we therefore
				// require the crypto API and do not support built-in fallback to lower quality random number
				// generators (like Math.random()).
				let getRandomValues;
				const rnds8 = new Uint8Array(16);
				function rng() {
					// lazy load so that environments that need to polyfill have a chance to do so
					if (!getRandomValues) {
						// getRandomValues needs to be invoked in a context where "this" is a Crypto implementation. Also,
						// find the complete implementation of crypto (msCrypto) on IE11.
						getRandomValues =
							(typeof crypto !== "undefined" &&
								crypto.getRandomValues &&
								crypto.getRandomValues.bind(crypto)) ||
							(typeof msCrypto !== "undefined" &&
								typeof msCrypto.getRandomValues === "function" &&
								msCrypto.getRandomValues.bind(msCrypto));

						if (!getRandomValues) {
							throw new Error(
								"crypto.getRandomValues() not supported. See https://github.com/uuidjs/uuid#getrandomvalues-not-supported",
							);
						}
					}

					return getRandomValues(rnds8);
				}

				/***/
			},

			/***/ "./node_modules/uuid/dist/esm-browser/stringify.js" /*!*********************************************************!*\
  !*** ./node_modules/uuid/dist/esm-browser/stringify.js ***!
  \*********************************************************/(
				__unused_webpack_module,
				__webpack_exports__,
				__webpack_require__,
			) {
				__webpack_require__.r(__webpack_exports__);
				/* harmony export */ __webpack_require__.d(__webpack_exports__, {
					/* harmony export */ default: () => __WEBPACK_DEFAULT_EXPORT__,
					/* harmony export */
				});
				/* harmony import */ const _validate_js__WEBPACK_IMPORTED_MODULE_0__ =
					__webpack_require__(
						/*! ./validate.js */ "./node_modules/uuid/dist/esm-browser/validate.js",
					);

				/**
				 * Convert array of 16 byte values to UUID string format of the form:
				 * XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX
				 */

				const byteToHex = [];

				for (let i = 0; i < 256; ++i) {
					byteToHex.push((i + 0x100).toString(16).substr(1));
				}

				function stringify(arr) {
					const offset =
						arguments.length > 1 && arguments[1] !== undefined
							? arguments[1]
							: 0;
					// Note: Be careful editing this code!  It's been tuned for performance
					// and works in ways you may not expect. See https://github.com/uuidjs/uuid/pull/434
					const uuid = `${
						byteToHex[arr[offset + 0]] +
						byteToHex[arr[offset + 1]] +
						byteToHex[arr[offset + 2]] +
						byteToHex[arr[offset + 3]]
					}-${byteToHex[arr[offset + 4]]}${byteToHex[arr[offset + 5]]}-${byteToHex[arr[offset + 6]]}${byteToHex[arr[offset + 7]]}-${byteToHex[arr[offset + 8]]}${byteToHex[arr[offset + 9]]}-${byteToHex[arr[offset + 10]]}${byteToHex[arr[offset + 11]]}${byteToHex[arr[offset + 12]]}${byteToHex[arr[offset + 13]]}${byteToHex[arr[offset + 14]]}${byteToHex[arr[offset + 15]]}`.toLowerCase(); // Consistency check for valid UUID.  If this throws, it's likely due to one
					// of the following:
					// - One or more input array values don't map to a hex octet (leading to
					// "undefined" in the uuid)
					// - Invalid input values for the RFC `version` or `variant` fields

					if (!(0, _validate_js__WEBPACK_IMPORTED_MODULE_0__.default)(uuid)) {
						throw TypeError("Stringified UUID is invalid");
					}

					return uuid;
				}

				/* harmony default export */ const __WEBPACK_DEFAULT_EXPORT__ =
					stringify;

				/***/
			},

			/***/ "./node_modules/uuid/dist/esm-browser/v4.js" /*!**************************************************!*\
  !*** ./node_modules/uuid/dist/esm-browser/v4.js ***!
  \**************************************************/(
				__unused_webpack_module,
				__webpack_exports__,
				__webpack_require__,
			) {
				__webpack_require__.r(__webpack_exports__);
				/* harmony export */ __webpack_require__.d(__webpack_exports__, {
					/* harmony export */ default: () => __WEBPACK_DEFAULT_EXPORT__,
					/* harmony export */
				});
				/* harmony import */ const _rng_js__WEBPACK_IMPORTED_MODULE_0__ =
					__webpack_require__(
						/*! ./rng.js */ "./node_modules/uuid/dist/esm-browser/rng.js",
					);
				/* harmony import */ const _stringify_js__WEBPACK_IMPORTED_MODULE_1__ =
					__webpack_require__(
						/*! ./stringify.js */ "./node_modules/uuid/dist/esm-browser/stringify.js",
					);

				function v4(options, buf, offset) {
					options = options || {};
					const rnds =
						options.random ||
						(options.rng || _rng_js__WEBPACK_IMPORTED_MODULE_0__.default)(); // Per 4.4, set bits for version and `clock_seq_hi_and_reserved`

					rnds[6] = (rnds[6] & 0x0f) | 0x40;
					rnds[8] = (rnds[8] & 0x3f) | 0x80; // Copy bytes to buffer, if provided

					if (buf) {
						offset = offset || 0;

						for (let i = 0; i < 16; ++i) {
							buf[offset + i] = rnds[i];
						}

						return buf;
					}

					return (0, _stringify_js__WEBPACK_IMPORTED_MODULE_1__.default)(rnds);
				}

				/* harmony default export */ const __WEBPACK_DEFAULT_EXPORT__ = v4;

				/***/
			},

			/***/ "./node_modules/uuid/dist/esm-browser/validate.js" /*!********************************************************!*\
  !*** ./node_modules/uuid/dist/esm-browser/validate.js ***!
  \********************************************************/(
				__unused_webpack_module,
				__webpack_exports__,
				__webpack_require__,
			) {
				__webpack_require__.r(__webpack_exports__);
				/* harmony export */ __webpack_require__.d(__webpack_exports__, {
					/* harmony export */ default: () => __WEBPACK_DEFAULT_EXPORT__,
					/* harmony export */
				});
				/* harmony import */ const _regex_js__WEBPACK_IMPORTED_MODULE_0__ =
					__webpack_require__(
						/*! ./regex.js */ "./node_modules/uuid/dist/esm-browser/regex.js",
					);

				function validate(uuid) {
					return (
						typeof uuid === "string" &&
						_regex_js__WEBPACK_IMPORTED_MODULE_0__.default.test(uuid)
					);
				}

				/* harmony default export */ const __WEBPACK_DEFAULT_EXPORT__ =
					validate;

				/***/
			},

			/***/ "./src/Child.ts" /*!**********************!*\
  !*** ./src/Child.ts ***!
  \**********************/(
				__unused_webpack_module,
				__webpack_exports__,
				__webpack_require__,
			) {
				__webpack_require__.r(__webpack_exports__);
				/* harmony export */ __webpack_require__.d(__webpack_exports__, {
					/* harmony export */ default: () => /* binding */ ChildAPI,
					/* harmony export */
				});
				/* harmony import */ const debug__WEBPACK_IMPORTED_MODULE_0__ =
					__webpack_require__(
						/*! debug */ "./node_modules/debug/src/browser.js",
					);
				/* harmony import */ const debug__WEBPACK_IMPORTED_MODULE_0___default =
					/*#__PURE__*/ __webpack_require__.n(
						debug__WEBPACK_IMPORTED_MODULE_0__,
					);
				/* harmony import */ const emittery__WEBPACK_IMPORTED_MODULE_1__ =
					__webpack_require__(
						/*! emittery */ "./node_modules/emittery/index.js",
					);
				/* harmony import */ const emittery__WEBPACK_IMPORTED_MODULE_1___default =
					/*#__PURE__*/ __webpack_require__.n(
						emittery__WEBPACK_IMPORTED_MODULE_1__,
					);
				/* harmony import */ const lodash_get__WEBPACK_IMPORTED_MODULE_2__ =
					__webpack_require__(
						/*! lodash.get */ "./node_modules/lodash.get/index.js",
					);
				/* harmony import */ const lodash_get__WEBPACK_IMPORTED_MODULE_2___default =
					/*#__PURE__*/ __webpack_require__.n(
						lodash_get__WEBPACK_IMPORTED_MODULE_2__,
					);
				/* harmony import */ const _constants__WEBPACK_IMPORTED_MODULE_3__ =
					__webpack_require__(/*! ./constants */ "./src/constants.ts");
				/* harmony import */ const _events__WEBPACK_IMPORTED_MODULE_4__ =
					__webpack_require__(/*! ./events */ "./src/events.ts");
				/* harmony import */ const _isValidEvent__WEBPACK_IMPORTED_MODULE_5__ =
					__webpack_require__(/*! ./isValidEvent */ "./src/isValidEvent.ts");
				function _typeof(o) {
					"@babel/helpers - typeof";
					return (
						(_typeof =
							"function" === typeof Symbol &&
							"symbol" === typeof Symbol.iterator
								? (o) => typeof o
								: (o) =>
										o &&
										"function" === typeof Symbol &&
										o.constructor === Symbol &&
										o !== Symbol.prototype
											? "symbol"
											: typeof o),
						_typeof(o)
					);
				}
				function _toConsumableArray(r) {
					return (
						_arrayWithoutHoles(r) ||
						_iterableToArray(r) ||
						_unsupportedIterableToArray(r) ||
						_nonIterableSpread()
					);
				}
				function _nonIterableSpread() {
					throw new TypeError(
						"Invalid attempt to spread non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.",
					);
				}
				function _unsupportedIterableToArray(r, a) {
					if (r) {
						if ("string" === typeof r) return _arrayLikeToArray(r, a);
						let t = {}.toString.call(r).slice(8, -1);
						return (
							"Object" === t && r.constructor && (t = r.constructor.name),
							"Map" === t || "Set" === t
								? Array.from(r)
								: "Arguments" === t ||
										/^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t)
									? _arrayLikeToArray(r, a)
									: void 0
						);
					}
				}
				function _iterableToArray(r) {
					if (
						("undefined" !== typeof Symbol && null != r[Symbol.iterator]) ||
						null != r["@@iterator"]
					)
						return Array.from(r);
				}
				function _arrayWithoutHoles(r) {
					if (Array.isArray(r)) return _arrayLikeToArray(r);
				}
				function _arrayLikeToArray(r, a) {
					(null == a || a > r.length) && (a = r.length);
					for (let e = 0, n = Array(a); e < a; e++) n[e] = r[e];
					return n;
				}
				function _regenerator() {
					/*! regenerator-runtime -- Copyright (c) 2014-present, Facebook, Inc. -- license (MIT): https://github.com/babel/babel/blob/main/packages/babel-helpers/LICENSE */ let e; /*! regenerator-runtime -- Copyright (c) 2014-present, Facebook, Inc. -- license (MIT): https://github.com/babel/babel/blob/main/packages/babel-helpers/LICENSE */
					let t; /*! regenerator-runtime -- Copyright (c) 2014-present, Facebook, Inc. -- license (MIT): https://github.com/babel/babel/blob/main/packages/babel-helpers/LICENSE */
					const r =
						"function" === typeof Symbol
							? Symbol
							: {}; /*! regenerator-runtime -- Copyright (c) 2014-present, Facebook, Inc. -- license (MIT): https://github.com/babel/babel/blob/main/packages/babel-helpers/LICENSE */
					const n =
						r.iterator ||
						"@@iterator"; /*! regenerator-runtime -- Copyright (c) 2014-present, Facebook, Inc. -- license (MIT): https://github.com/babel/babel/blob/main/packages/babel-helpers/LICENSE */
					const o = r.toStringTag || "@@toStringTag";
					function i(r, n, o, i) {
						const c = n && n.prototype instanceof Generator ? n : Generator;
						const u = Object.create(c.prototype);
						return (
							_regeneratorDefine2(
								u,
								"_invoke",
								((r, n, o) => {
									let i;
									let c;
									let u;
									let f = 0;
									const p = o || [];
									let y = !1;
									const G = {
										p: 0,
										n: 0,
										v: e,
										a: d,
										f: d.bind(e, 4),
										d: function d(t, r) {
											return (i = t), (c = 0), (u = e), (G.n = r), a;
										},
									};
									function d(r, n) {
										for (
											c = r, u = n, t = 0;
											!y && f && !o && t < p.length;
											t++
										) {
											let o;
											const i = p[t];
											const d = G.p;
											const l = i[2];
											r > 3
												? (o = l === n) &&
													((u = i[(c = i[4]) ? 5 : ((c = 3), 3)]),
													(i[4] = i[5] = e))
												: i[0] <= d &&
													((o = r < 2 && d < i[1])
														? ((c = 0), (G.v = n), (G.n = i[1]))
														: d < l &&
															(o = r < 3 || i[0] > n || n > l) &&
															((i[4] = r), (i[5] = n), (G.n = l), (c = 0)));
										}
										if (o || r > 1) return a;
										throw ((y = !0), n);
									}
									return (o, p, l) => {
										if (f > 1) throw TypeError("Generator is already running");
										for (
											y && 1 === p && d(p, l), c = p, u = l;
											(t = c < 2 ? e : u) || !y;
										) {
											i ||
												(c
													? c < 3
														? (c > 1 && (G.n = -1), d(c, u))
														: (G.n = u)
													: (G.v = u));
											try {
												if (((f = 2), i)) {
													if ((c || (o = "next"), (t = i[o]))) {
														if (!(t = t.call(i, u)))
															throw TypeError(
																"iterator result is not an object",
															);
														if (!t.done) return t;
														(u = t.value), c < 2 && (c = 0);
													} else
														1 === c && (t = i.return) && t.call(i),
															c < 2 &&
																((u = TypeError(
																	`The iterator does not provide a '${o}' method`,
																)),
																(c = 1));
													i = e;
												} else if ((t = (y = G.n < 0) ? u : r.call(n, G)) !== a)
													break;
											} catch (t) {
												(i = e), (c = 1), (u = t);
											} finally {
												f = 1;
											}
										}
										return { value: t, done: y };
									};
								})(r, o, i),
								!0,
							),
							u
						);
					}
					const a = {};
					function Generator() {}
					function GeneratorFunction() {}
					function GeneratorFunctionPrototype() {}
					t = Object.getPrototypeOf;
					const c = [][n]
						? t(t([][n]()))
						: (_regeneratorDefine2((t = {}), n, function () {
								return this;
							}),
							t);
					const u =
						(GeneratorFunctionPrototype.prototype =
						Generator.prototype =
							Object.create(c));
					function f(e) {
						return (
							Object.setPrototypeOf
								? Object.setPrototypeOf(e, GeneratorFunctionPrototype)
								: ((e.__proto__ = GeneratorFunctionPrototype),
									_regeneratorDefine2(e, o, "GeneratorFunction")),
							(e.prototype = Object.create(u)),
							e
						);
					}
					return (
						(GeneratorFunction.prototype = GeneratorFunctionPrototype),
						_regeneratorDefine2(u, "constructor", GeneratorFunctionPrototype),
						_regeneratorDefine2(
							GeneratorFunctionPrototype,
							"constructor",
							GeneratorFunction,
						),
						(GeneratorFunction.displayName = "GeneratorFunction"),
						_regeneratorDefine2(
							GeneratorFunctionPrototype,
							o,
							"GeneratorFunction",
						),
						_regeneratorDefine2(u),
						_regeneratorDefine2(u, o, "Generator"),
						_regeneratorDefine2(u, n, function () {
							return this;
						}),
						_regeneratorDefine2(u, "toString", () => "[object Generator]"),
						(_regenerator = function _regenerator() {
							return { w: i, m: f };
						})()
					);
				}
				function _regeneratorDefine2(e, r, n, t) {
					let i = Object.defineProperty;
					try {
						i({}, "", {});
					} catch (e) {
						i = 0;
					}
					(_regeneratorDefine2 = function _regeneratorDefine(e, r, n, t) {
						function o(r, n) {
							_regeneratorDefine2(e, r, function (e) {
								return this._invoke(r, n, e);
							});
						}
						r
							? i
								? i(e, r, {
										value: n,
										enumerable: !t,
										configurable: !t,
										writable: !t,
									})
								: (e[r] = n)
							: (o("next", 0), o("throw", 1), o("return", 2));
					}),
						_regeneratorDefine2(e, r, n, t);
				}
				function asyncGeneratorStep(n, t, e, r, o, a, c) {
					try {
						const i = n[a](c);
						const u = i.value;
					} catch (n) {
						return void e(n);
					}
					i.done ? t(u) : Promise.resolve(u).then(r, o);
				}
				function _asyncToGenerator(n) {
					return function () {
						const e = arguments;
						return new Promise((r, o) => {
							const a = n.apply(this, e);
							function _next(n) {
								asyncGeneratorStep(a, r, o, _next, _throw, "next", n);
							}
							function _throw(n) {
								asyncGeneratorStep(a, r, o, _next, _throw, "throw", n);
							}
							_next(void 0);
						});
					};
				}
				function _classCallCheck(a, n) {
					if (!(a instanceof n))
						throw new TypeError("Cannot call a class as a function");
				}
				function _defineProperties(e, r) {
					for (let t = 0; t < r.length; t++) {
						const o = r[t];
						(o.enumerable = o.enumerable || !1),
							(o.configurable = !0),
							"value" in o && (o.writable = !0),
							Object.defineProperty(e, _toPropertyKey(o.key), o);
					}
				}
				function _createClass(e, r, t) {
					return (
						r && _defineProperties(e.prototype, r),
						t && _defineProperties(e, t),
						Object.defineProperty(e, "prototype", { writable: !1 }),
						e
					);
				}
				function _callSuper(t, o, e) {
					return (
						(o = _getPrototypeOf(o)),
						_possibleConstructorReturn(
							t,
							_isNativeReflectConstruct()
								? Reflect.construct(o, e || [], _getPrototypeOf(t).constructor)
								: o.apply(t, e),
						)
					);
				}
				function _possibleConstructorReturn(t, e) {
					if (e && ("object" === _typeof(e) || "function" === typeof e))
						return e;
					if (void 0 !== e)
						throw new TypeError(
							"Derived constructors may only return object or undefined",
						);
					return _assertThisInitialized(t);
				}
				function _assertThisInitialized(e) {
					if (void 0 === e)
						throw new ReferenceError(
							"this hasn't been initialised - super() hasn't been called",
						);
					return e;
				}
				function _isNativeReflectConstruct() {
					try {
						const t = !Boolean.prototype.valueOf.call(
							Reflect.construct(Boolean, [], () => {}),
						);
					} catch (t) {}
					return (_isNativeReflectConstruct =
						function _isNativeReflectConstruct() {
							return !!t;
						})();
				}
				function _getPrototypeOf(t) {
					return (
						(_getPrototypeOf = Object.setPrototypeOf
							? Object.getPrototypeOf.bind()
							: (t) => t.__proto__ || Object.getPrototypeOf(t)),
						_getPrototypeOf(t)
					);
				}
				function _inherits(t, e) {
					if ("function" !== typeof e && null !== e)
						throw new TypeError(
							"Super expression must either be null or a function",
						);
					(t.prototype = Object.create(e?.prototype, {
						constructor: { value: t, writable: !0, configurable: !0 },
					})),
						Object.defineProperty(t, "prototype", { writable: !1 }),
						e && _setPrototypeOf(t, e);
				}
				function _setPrototypeOf(t, e) {
					return (
						(_setPrototypeOf = Object.setPrototypeOf
							? Object.setPrototypeOf.bind()
							: (t, e) => ((t.__proto__ = e), t)),
						_setPrototypeOf(t, e)
					);
				}
				function _defineProperty(e, r, t) {
					return (
						(r = _toPropertyKey(r)) in e
							? Object.defineProperty(e, r, {
									value: t,
									enumerable: !0,
									configurable: !0,
									writable: !0,
								})
							: (e[r] = t),
						e
					);
				}
				function _toPropertyKey(t) {
					const i = _toPrimitive(t, "string");
					return "symbol" === _typeof(i) ? i : `${i}`;
				}
				function _toPrimitive(t, r) {
					if ("object" !== _typeof(t) || !t) return t;
					const e = t[Symbol.toPrimitive];
					if (void 0 !== e) {
						const i = e.call(t, r || "default");
						if ("object" !== _typeof(i)) return i;
						throw new TypeError("@@toPrimitive must return a primitive value.");
					}
					return ("string" === r ? String : Number)(t);
				}

				const debug =
					debug__WEBPACK_IMPORTED_MODULE_0___default()("ibridge:child");
				const ChildAPI = /*#__PURE__*/ ((_Emittery) => {
					function ChildAPI(model, context) {
						let _this;
						_classCallCheck(this, ChildAPI);
						_this = _callSuper(this, ChildAPI);
						_defineProperty(_this, "model", void 0);
						_defineProperty(_this, "parent", void 0);
						_defineProperty(_this, "child", void 0);
						_defineProperty(_this, "parentOrigin", void 0);
						_defineProperty(_this, "context", void 0);
						_this.child = window;
						_this.parent = _this.child.parent;
						_this.model = model;
						_this.context = context;
						_this.setListeners();
						return _this;
					}
					_inherits(ChildAPI, _Emittery);
					return _createClass(ChildAPI, [
						{
							key: "setListeners",
							value: function setListeners() {
								debug("setting up main listeners");
								this.child.addEventListener(
									"message",
									this.dispatcher.bind(this),
								);
								this.on(
									_constants__WEBPACK_IMPORTED_MODULE_3__.GET_REQUEST,
									this.handleGet.bind(this),
								);
							},
						},
						{
							key: "dispatcher",
							value: (() => {
								const _dispatcher = _asyncToGenerator(
									/*#__PURE__*/ _regenerator().m(function _callee(event) {
										let data;
										let type;
										let kind;
										let eventName;
										let isHandshake;
										let _ref;
										let _eventName;
										let _data;
										return _regenerator().w(
											function (_context) {
												while (1)
													switch (_context.n) {
														case 0:
															debug("dispatcher got event %O", event);
															// We only want to set this up on the first handshake request
															if (!this.parentOrigin) {
																debug(
																	"no parentOrigin, trying to use event.origin %s",
																	event.origin,
																);
																data = event.data || {};
																(type = data.type),
																	(kind = data.kind),
																	(eventName = data.eventName);
																isHandshake =
																	kind ===
																		_constants__WEBPACK_IMPORTED_MODULE_3__.PARENT_EMIT &&
																	eventName ===
																		_constants__WEBPACK_IMPORTED_MODULE_3__.HANDHSAKE_START &&
																	type ===
																		_constants__WEBPACK_IMPORTED_MODULE_3__.MESSAGE_TYPE;
																if (isHandshake) {
																	debug("handshake detected, saving origin");
																	this.parentOrigin = event.origin;
																} else {
																	debug(
																		"this is not a handshake, not saving the origin",
																	);
																}
															}
															if (
																(0,
																_isValidEvent__WEBPACK_IMPORTED_MODULE_5__.default)(
																	event,
																	this.parentOrigin,
																)
															) {
																_context.n = 1;
																break;
															}
															debug(
																"parent origin mismatch. Expected %s got %s",
																this.parentOrigin,
																event.origin,
															);
															return _context.a(2);
														case 1:
															if (
																event.data.kind ===
																_constants__WEBPACK_IMPORTED_MODULE_3__.PARENT_EMIT
															) {
																(_ref = event.data),
																	(_eventName = _ref.eventName),
																	(_data = _ref.data);
																debug(
																	'dispatcher emit internally "%s" with data %O',
																	_eventName,
																	_data,
																);
																this.emit(_eventName, _data);
															}
														case 2:
															return _context.a(2);
													}
											},
											_callee,
											this,
										);
									}),
								);
								function dispatcher(_x) {
									return _dispatcher.apply(this, arguments);
								}
								return dispatcher;
							})(),
						},
						{
							key: "emitToParent",
							value: function emitToParent(eventName, data) {
								debug('emitToParent "%s" with data %O', eventName, data);
								this.parent.postMessage(
									(0, _events__WEBPACK_IMPORTED_MODULE_4__.createChildEmit)(
										eventName,
										data,
									),
									this.parentOrigin,
								);
							},
						},
						{
							key: "handshake",
							value: (() => {
								const _handshake = _asyncToGenerator(
									/*#__PURE__*/ _regenerator().m(function _callee2() {
										return _regenerator().w(
											function (_context2) {
												while (1)
													switch (_context2.n) {
														case 0:
															_context2.n = 1;
															return this.once(
																_constants__WEBPACK_IMPORTED_MODULE_3__.HANDHSAKE_START,
															);
														case 1:
															debug("received handshake from Parent");
															debug("sending handshake reply to Parent");
															this.emitToParent(
																_constants__WEBPACK_IMPORTED_MODULE_3__.HANDSHAKE_REPLY,
																undefined,
															);
															debug("handshake ok");
															return _context2.a(2, this);
													}
											},
											_callee2,
											this,
										);
									}),
								);
								function handshake() {
									return _handshake.apply(this, arguments);
								}
								return handshake;
							})(),
						},
						{
							key: "handleGet",
							value: (() => {
								const _handleGet = _asyncToGenerator(
									/*#__PURE__*/ _regenerator().m(function _callee3(_ref2) {
										let id;
										let property;
										let args;
										let fn;
										let value;
										let error;
										let _t;
										return _regenerator().w(
											function (_context3) {
												while (1)
													switch ((_context3.p = _context3.n)) {
														case 0:
															(id = _ref2.id),
																(property = _ref2.property),
																(args = _ref2.args);
															// property might be a full lodash path
															fn =
																lodash_get__WEBPACK_IMPORTED_MODULE_2___default()(
																	this.model,
																	property,
																);
															_context3.p = 1;
															if (!(typeof fn !== "function")) {
																_context3.n = 2;
																break;
															}
															debug(
																"the model "
																	.concat(
																		property,
																		" was called, but it isn't a function, got ",
																	)
																	.concat(fn),
															);
															throw new Error("model function not found");
														case 2:
															_context3.n = 3;
															return fn.call.apply(
																fn,
																[this.context].concat(_toConsumableArray(args)),
															);
														case 3:
															value = _context3.v;
															_context3.n = 5;
															break;
														case 4:
															_context3.p = 4;
															_t = _context3.v;
															error = _t;
														case 5:
															this.emitToParent(
																(0,
																_events__WEBPACK_IMPORTED_MODULE_4__.getResponse)(
																	id,
																),
																{
																	id: id,
																	property: property,
																	value: value,
																	error: error,
																},
															);
														case 6:
															return _context3.a(2);
													}
											},
											_callee3,
											this,
											[[1, 4]],
										);
									}),
								);
								function handleGet(_x2) {
									return _handleGet.apply(this, arguments);
								}
								return handleGet;
							})(),
						},
					]);
				})(emittery__WEBPACK_IMPORTED_MODULE_1___default());

				/***/
			},

			/***/ "./src/Parent.ts" /*!***********************!*\
  !*** ./src/Parent.ts ***!
  \***********************/(
				__unused_webpack_module,
				__webpack_exports__,
				__webpack_require__,
			) {
				__webpack_require__.r(__webpack_exports__);
				/* harmony export */ __webpack_require__.d(__webpack_exports__, {
					/* harmony export */ default: () => /* binding */ ParentAPI,
					/* harmony export */ timeout: () => /* binding */ timeout,
					/* harmony export */
				});
				/* harmony import */ const uuid__WEBPACK_IMPORTED_MODULE_0__ =
					__webpack_require__(
						/*! uuid */ "./node_modules/uuid/dist/esm-browser/v4.js",
					);
				/* harmony import */ const debug__WEBPACK_IMPORTED_MODULE_1__ =
					__webpack_require__(
						/*! debug */ "./node_modules/debug/src/browser.js",
					);
				/* harmony import */ const debug__WEBPACK_IMPORTED_MODULE_1___default =
					/*#__PURE__*/ __webpack_require__.n(
						debug__WEBPACK_IMPORTED_MODULE_1__,
					);
				/* harmony import */ const emittery__WEBPACK_IMPORTED_MODULE_2__ =
					__webpack_require__(
						/*! emittery */ "./node_modules/emittery/index.js",
					);
				/* harmony import */ const emittery__WEBPACK_IMPORTED_MODULE_2___default =
					/*#__PURE__*/ __webpack_require__.n(
						emittery__WEBPACK_IMPORTED_MODULE_2__,
					);
				/* harmony import */ const _events__WEBPACK_IMPORTED_MODULE_3__ =
					__webpack_require__(/*! ./events */ "./src/events.ts");
				/* harmony import */ const _isValidEvent__WEBPACK_IMPORTED_MODULE_4__ =
					__webpack_require__(/*! ./isValidEvent */ "./src/isValidEvent.ts");
				/* harmony import */ const _constants__WEBPACK_IMPORTED_MODULE_5__ =
					__webpack_require__(/*! ./constants */ "./src/constants.ts");
				function _typeof(o) {
					"@babel/helpers - typeof";
					return (
						(_typeof =
							"function" === typeof Symbol &&
							"symbol" === typeof Symbol.iterator
								? (o) => typeof o
								: (o) =>
										o &&
										"function" === typeof Symbol &&
										o.constructor === Symbol &&
										o !== Symbol.prototype
											? "symbol"
											: typeof o),
						_typeof(o)
					);
				}
				function _regenerator() {
					/*! regenerator-runtime -- Copyright (c) 2014-present, Facebook, Inc. -- license (MIT): https://github.com/babel/babel/blob/main/packages/babel-helpers/LICENSE */ let e; /*! regenerator-runtime -- Copyright (c) 2014-present, Facebook, Inc. -- license (MIT): https://github.com/babel/babel/blob/main/packages/babel-helpers/LICENSE */
					let t; /*! regenerator-runtime -- Copyright (c) 2014-present, Facebook, Inc. -- license (MIT): https://github.com/babel/babel/blob/main/packages/babel-helpers/LICENSE */
					const r =
						"function" === typeof Symbol
							? Symbol
							: {}; /*! regenerator-runtime -- Copyright (c) 2014-present, Facebook, Inc. -- license (MIT): https://github.com/babel/babel/blob/main/packages/babel-helpers/LICENSE */
					const n =
						r.iterator ||
						"@@iterator"; /*! regenerator-runtime -- Copyright (c) 2014-present, Facebook, Inc. -- license (MIT): https://github.com/babel/babel/blob/main/packages/babel-helpers/LICENSE */
					const o = r.toStringTag || "@@toStringTag";
					function i(r, n, o, i) {
						const c = n && n.prototype instanceof Generator ? n : Generator;
						const u = Object.create(c.prototype);
						return (
							_regeneratorDefine2(
								u,
								"_invoke",
								((r, n, o) => {
									let i;
									let c;
									let u;
									let f = 0;
									const p = o || [];
									let y = !1;
									const G = {
										p: 0,
										n: 0,
										v: e,
										a: d,
										f: d.bind(e, 4),
										d: function d(t, r) {
											return (i = t), (c = 0), (u = e), (G.n = r), a;
										},
									};
									function d(r, n) {
										for (
											c = r, u = n, t = 0;
											!y && f && !o && t < p.length;
											t++
										) {
											let o;
											const i = p[t];
											const d = G.p;
											const l = i[2];
											r > 3
												? (o = l === n) &&
													((u = i[(c = i[4]) ? 5 : ((c = 3), 3)]),
													(i[4] = i[5] = e))
												: i[0] <= d &&
													((o = r < 2 && d < i[1])
														? ((c = 0), (G.v = n), (G.n = i[1]))
														: d < l &&
															(o = r < 3 || i[0] > n || n > l) &&
															((i[4] = r), (i[5] = n), (G.n = l), (c = 0)));
										}
										if (o || r > 1) return a;
										throw ((y = !0), n);
									}
									return (o, p, l) => {
										if (f > 1) throw TypeError("Generator is already running");
										for (
											y && 1 === p && d(p, l), c = p, u = l;
											(t = c < 2 ? e : u) || !y;
										) {
											i ||
												(c
													? c < 3
														? (c > 1 && (G.n = -1), d(c, u))
														: (G.n = u)
													: (G.v = u));
											try {
												if (((f = 2), i)) {
													if ((c || (o = "next"), (t = i[o]))) {
														if (!(t = t.call(i, u)))
															throw TypeError(
																"iterator result is not an object",
															);
														if (!t.done) return t;
														(u = t.value), c < 2 && (c = 0);
													} else
														1 === c && (t = i.return) && t.call(i),
															c < 2 &&
																((u = TypeError(
																	`The iterator does not provide a '${o}' method`,
																)),
																(c = 1));
													i = e;
												} else if ((t = (y = G.n < 0) ? u : r.call(n, G)) !== a)
													break;
											} catch (t) {
												(i = e), (c = 1), (u = t);
											} finally {
												f = 1;
											}
										}
										return { value: t, done: y };
									};
								})(r, o, i),
								!0,
							),
							u
						);
					}
					const a = {};
					function Generator() {}
					function GeneratorFunction() {}
					function GeneratorFunctionPrototype() {}
					t = Object.getPrototypeOf;
					const c = [][n]
						? t(t([][n]()))
						: (_regeneratorDefine2((t = {}), n, function () {
								return this;
							}),
							t);
					const u =
						(GeneratorFunctionPrototype.prototype =
						Generator.prototype =
							Object.create(c));
					function f(e) {
						return (
							Object.setPrototypeOf
								? Object.setPrototypeOf(e, GeneratorFunctionPrototype)
								: ((e.__proto__ = GeneratorFunctionPrototype),
									_regeneratorDefine2(e, o, "GeneratorFunction")),
							(e.prototype = Object.create(u)),
							e
						);
					}
					return (
						(GeneratorFunction.prototype = GeneratorFunctionPrototype),
						_regeneratorDefine2(u, "constructor", GeneratorFunctionPrototype),
						_regeneratorDefine2(
							GeneratorFunctionPrototype,
							"constructor",
							GeneratorFunction,
						),
						(GeneratorFunction.displayName = "GeneratorFunction"),
						_regeneratorDefine2(
							GeneratorFunctionPrototype,
							o,
							"GeneratorFunction",
						),
						_regeneratorDefine2(u),
						_regeneratorDefine2(u, o, "Generator"),
						_regeneratorDefine2(u, n, function () {
							return this;
						}),
						_regeneratorDefine2(u, "toString", () => "[object Generator]"),
						(_regenerator = function _regenerator() {
							return { w: i, m: f };
						})()
					);
				}
				function _regeneratorDefine2(e, r, n, t) {
					let i = Object.defineProperty;
					try {
						i({}, "", {});
					} catch (e) {
						i = 0;
					}
					(_regeneratorDefine2 = function _regeneratorDefine(e, r, n, t) {
						function o(r, n) {
							_regeneratorDefine2(e, r, function (e) {
								return this._invoke(r, n, e);
							});
						}
						r
							? i
								? i(e, r, {
										value: n,
										enumerable: !t,
										configurable: !t,
										writable: !t,
									})
								: (e[r] = n)
							: (o("next", 0), o("throw", 1), o("return", 2));
					}),
						_regeneratorDefine2(e, r, n, t);
				}
				function asyncGeneratorStep(n, t, e, r, o, a, c) {
					try {
						const i = n[a](c);
						const u = i.value;
					} catch (n) {
						return void e(n);
					}
					i.done ? t(u) : Promise.resolve(u).then(r, o);
				}
				function _asyncToGenerator(n) {
					return function () {
						const e = arguments;
						return new Promise((r, o) => {
							const a = n.apply(this, e);
							function _next(n) {
								asyncGeneratorStep(a, r, o, _next, _throw, "next", n);
							}
							function _throw(n) {
								asyncGeneratorStep(a, r, o, _next, _throw, "throw", n);
							}
							_next(void 0);
						});
					};
				}
				function _toConsumableArray(r) {
					return (
						_arrayWithoutHoles(r) ||
						_iterableToArray(r) ||
						_unsupportedIterableToArray(r) ||
						_nonIterableSpread()
					);
				}
				function _nonIterableSpread() {
					throw new TypeError(
						"Invalid attempt to spread non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.",
					);
				}
				function _unsupportedIterableToArray(r, a) {
					if (r) {
						if ("string" === typeof r) return _arrayLikeToArray(r, a);
						let t = {}.toString.call(r).slice(8, -1);
						return (
							"Object" === t && r.constructor && (t = r.constructor.name),
							"Map" === t || "Set" === t
								? Array.from(r)
								: "Arguments" === t ||
										/^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t)
									? _arrayLikeToArray(r, a)
									: void 0
						);
					}
				}
				function _iterableToArray(r) {
					if (
						("undefined" !== typeof Symbol && null != r[Symbol.iterator]) ||
						null != r["@@iterator"]
					)
						return Array.from(r);
				}
				function _arrayWithoutHoles(r) {
					if (Array.isArray(r)) return _arrayLikeToArray(r);
				}
				function _arrayLikeToArray(r, a) {
					(null == a || a > r.length) && (a = r.length);
					for (let e = 0, n = Array(a); e < a; e++) n[e] = r[e];
					return n;
				}
				function _classCallCheck(a, n) {
					if (!(a instanceof n))
						throw new TypeError("Cannot call a class as a function");
				}
				function _defineProperties(e, r) {
					for (let t = 0; t < r.length; t++) {
						const o = r[t];
						(o.enumerable = o.enumerable || !1),
							(o.configurable = !0),
							"value" in o && (o.writable = !0),
							Object.defineProperty(e, _toPropertyKey(o.key), o);
					}
				}
				function _createClass(e, r, t) {
					return (
						r && _defineProperties(e.prototype, r),
						t && _defineProperties(e, t),
						Object.defineProperty(e, "prototype", { writable: !1 }),
						e
					);
				}
				function _callSuper(t, o, e) {
					return (
						(o = _getPrototypeOf(o)),
						_possibleConstructorReturn(
							t,
							_isNativeReflectConstruct()
								? Reflect.construct(o, e || [], _getPrototypeOf(t).constructor)
								: o.apply(t, e),
						)
					);
				}
				function _possibleConstructorReturn(t, e) {
					if (e && ("object" === _typeof(e) || "function" === typeof e))
						return e;
					if (void 0 !== e)
						throw new TypeError(
							"Derived constructors may only return object or undefined",
						);
					return _assertThisInitialized(t);
				}
				function _assertThisInitialized(e) {
					if (void 0 === e)
						throw new ReferenceError(
							"this hasn't been initialised - super() hasn't been called",
						);
					return e;
				}
				function _isNativeReflectConstruct() {
					try {
						const t = !Boolean.prototype.valueOf.call(
							Reflect.construct(Boolean, [], () => {}),
						);
					} catch (t) {}
					return (_isNativeReflectConstruct =
						function _isNativeReflectConstruct() {
							return !!t;
						})();
				}
				function _getPrototypeOf(t) {
					return (
						(_getPrototypeOf = Object.setPrototypeOf
							? Object.getPrototypeOf.bind()
							: (t) => t.__proto__ || Object.getPrototypeOf(t)),
						_getPrototypeOf(t)
					);
				}
				function _inherits(t, e) {
					if ("function" !== typeof e && null !== e)
						throw new TypeError(
							"Super expression must either be null or a function",
						);
					(t.prototype = Object.create(e?.prototype, {
						constructor: { value: t, writable: !0, configurable: !0 },
					})),
						Object.defineProperty(t, "prototype", { writable: !1 }),
						e && _setPrototypeOf(t, e);
				}
				function _setPrototypeOf(t, e) {
					return (
						(_setPrototypeOf = Object.setPrototypeOf
							? Object.setPrototypeOf.bind()
							: (t, e) => ((t.__proto__ = e), t)),
						_setPrototypeOf(t, e)
					);
				}
				function _defineProperty(e, r, t) {
					return (
						(r = _toPropertyKey(r)) in e
							? Object.defineProperty(e, r, {
									value: t,
									enumerable: !0,
									configurable: !0,
									writable: !0,
								})
							: (e[r] = t),
						e
					);
				}
				function _toPropertyKey(t) {
					const i = _toPrimitive(t, "string");
					return "symbol" === _typeof(i) ? i : `${i}`;
				}
				function _toPrimitive(t, r) {
					if ("object" !== _typeof(t) || !t) return t;
					const e = t[Symbol.toPrimitive];
					if (void 0 !== e) {
						const i = e.call(t, r || "default");
						if ("object" !== _typeof(i)) return i;
						throw new TypeError("@@toPrimitive must return a primitive value.");
					}
					return ("string" === r ? String : Number)(t);
				}

				const debug =
					debug__WEBPACK_IMPORTED_MODULE_1___default()("ibridge:parent");
				const ParentAPI = /*#__PURE__*/ ((_Emittery) => {
					function ParentAPI(_ref) {
						let _this$frame$classList;
						let _this$frame$contentDo;
						let _this;
						const _ref$container = _ref.container;
						const container =
							_ref$container === void 0 ? document.body : _ref$container;
						const url = _ref.url;
						const _ref$name = _ref.name;
						const name = _ref$name === void 0 ? "" : _ref$name;
						const _ref$classList = _ref.classList;
						const classList = _ref$classList === void 0 ? [] : _ref$classList;
						const _ref$showIframe = _ref.showIframe;
						const showIframe =
							_ref$showIframe === void 0 ? false : _ref$showIframe;
						_classCallCheck(this, ParentAPI);
						_this = _callSuper(this, ParentAPI);
						_defineProperty(_this, "url", void 0);
						_defineProperty(_this, "parent", void 0);
						_defineProperty(_this, "child", void 0);
						_defineProperty(_this, "frame", void 0);
						_defineProperty(_this, "childOrigin", void 0);
						_defineProperty(_this, "container", void 0);
						_this.url = url;
						_this.container = container;
						_this.parent = window;
						_this.frame = document.createElement("iframe");
						_this.frame.name = name;
						(_this$frame$classList = _this.frame.classList).add.apply(
							_this$frame$classList,
							_toConsumableArray(classList),
						);
						if (!showIframe) {
							// Make it invisible
							_this.frame.style.width = "0";
							_this.frame.style.height = "0";
							_this.frame.style.border = "0";
						}
						debug("Loading frame %s", url);
						_this.container.appendChild(_this.frame);
						_this.child =
							_this.frame.contentWindow ||
							((_this$frame$contentDo = _this.frame.contentDocument) === null ||
							_this$frame$contentDo === void 0
								? void 0
								: _this$frame$contentDo.parentWindow);
						_this.childOrigin = resolveOrigin(url);
						debug("setting up main listeners");
						_this.parent.addEventListener(
							"message",
							_this.dispatcher.bind(_this),
							false,
						);
						return _this;
					}
					_inherits(ParentAPI, _Emittery);
					return _createClass(ParentAPI, [
						{
							key: "dispatcher",
							value: function dispatcher(event) {
								debug("dispatcher got event %O", event);
								if (
									!(0, _isValidEvent__WEBPACK_IMPORTED_MODULE_4__.default)(
										event,
										this.childOrigin,
									)
								) {
									debug(
										"parent origin mismatch. Expected %s got %s",
										this.childOrigin,
										event.origin,
									);
									return;
								}
								if (
									event.data.kind ===
									_constants__WEBPACK_IMPORTED_MODULE_5__.CHILD_EMIT
								) {
									const _ref2 = event.data;
									const eventName = _ref2.eventName;
									const data = _ref2.data;
									debug(
										'dispatcher emit internally "%s" with data %O',
										eventName,
										data,
									);
									this.emit(eventName, data);
								}
							},
						},
						{
							key: "emitToChild",
							value: function emitToChild(eventName, data) {
								debug('emitToChild "%s" with data %O', eventName, data);
								this.child.postMessage(
									(0, _events__WEBPACK_IMPORTED_MODULE_3__.createParentEmit)(
										eventName,
										data,
									),
									this.childOrigin,
								);
							},
						},
						{
							key: "handshake",
							value: (() => {
								const _handshake = _asyncToGenerator(
									/*#__PURE__*/ _regenerator().m(function _callee3() {
										const _this2 = this;
										let attempt;
										let tryHandshake;
										return _regenerator().w((_context3) => {
											while (1)
												switch (_context3.n) {
													case 0:
														debug("starting handshake");
														attempt = 0;
														tryHandshake = /*#__PURE__*/ (() => {
															const _ref3 = _asyncToGenerator(
																/*#__PURE__*/ _regenerator().m(
																	function _callee() {
																		let _t;
																		return _regenerator().w(
																			(_context) => {
																				while (1)
																					switch ((_context.p = _context.n)) {
																						case 0:
																							if (
																								!(
																									attempt <
																									ParentAPI.maxHandshakeRequests
																								)
																							) {
																								_context.n = 5;
																								break;
																							}
																							attempt++;
																							debug(
																								"handshake attempt %s %s",
																								attempt,
																								_this2.childOrigin,
																							);
																							_this2.emitToChild(
																								_constants__WEBPACK_IMPORTED_MODULE_5__.HANDHSAKE_START,
																								undefined,
																							);
																							_context.p = 1;
																							_context.n = 2;
																							return Promise.race([
																								_this2.once(
																									_constants__WEBPACK_IMPORTED_MODULE_5__.HANDSHAKE_REPLY,
																								),
																								timeout(500),
																							]);
																						case 2:
																							_context.n = 4;
																							break;
																						case 3:
																							_context.p = 3;
																							_t = _context.v;
																							return _context.a(3, 0);
																						case 4:
																							debug(
																								"Received handshake reply from Child",
																							);
																							// Clean up any outstanding handhsake reply "once" listeners
																							_this2.clearListeners(
																								_constants__WEBPACK_IMPORTED_MODULE_5__.HANDSHAKE_REPLY,
																							);
																							return _context.a(2);
																						case 5:
																							throw new Error(
																								"maximum handshake attempts reached",
																							);
																						case 6:
																							return _context.a(2);
																					}
																			},
																			_callee,
																			null,
																			[[1, 3]],
																		);
																	},
																),
															);
															return function tryHandshake() {
																return _ref3.apply(this, arguments);
															};
														})();
														return _context3.a(
															2,
															new Promise((resolve, reject) => {
																debug("waiting for iframe to load");
																_this2.frame.addEventListener(
																	"load",
																	/*#__PURE__*/ _asyncToGenerator(
																		/*#__PURE__*/ _regenerator().m(
																			function _callee2() {
																				let _t2;
																				return _regenerator().w(
																					(_context2) => {
																						while (1)
																							switch (
																								(_context2.p = _context2.n)
																							) {
																								case 0:
																									debug("child frame loaded");
																									_context2.p = 1;
																									_context2.n = 2;
																									return tryHandshake();
																								case 2:
																									debug("handshake ok");
																									resolve(_this2);
																									_context2.n = 4;
																									break;
																								case 3:
																									_context2.p = 3;
																									_t2 = _context2.v;
																									reject(_t2);
																								case 4:
																									return _context2.a(2);
																							}
																					},
																					_callee2,
																					null,
																					[[1, 3]],
																				);
																			},
																		),
																	),
																);
																// kick the iframe loading process off
																_this2.frame.src = _this2.url;
															}),
														);
												}
										}, _callee3);
									}),
								);
								function handshake() {
									return _handshake.apply(this, arguments);
								}
								return handshake;
							})(),
						},
						{
							key: "get",
							value: (() => {
								const _get = _asyncToGenerator(
									/*#__PURE__*/ _regenerator().m(function _callee4(property) {
										let id;
										let _len;
										let args;
										let _key;
										let eventName;
										let _ref5;
										let value;
										let error;
										const _args4 = arguments;
										return _regenerator().w(
											function (_context4) {
												while (1)
													switch (_context4.n) {
														case 0:
															id = (0,
															uuid__WEBPACK_IMPORTED_MODULE_0__.default)();
															for (
																_len = _args4.length,
																	args = new Array(_len > 1 ? _len - 1 : 0),
																	_key = 1;
																_key < _len;
																_key++
															) {
																args[_key - 1] = _args4[_key];
															}
															this.emitToChild(
																_constants__WEBPACK_IMPORTED_MODULE_5__.GET_REQUEST,
																{
																	id: id,
																	property: property,
																	args: args,
																},
															);
															eventName = (0,
															_events__WEBPACK_IMPORTED_MODULE_3__.getResponse)(
																id,
															);
															debug(
																"get await for response event %s",
																eventName,
															);
															_context4.n = 1;
															return this.once(eventName);
														case 1:
															_ref5 = _context4.v;
															value = _ref5.value;
															error = _ref5.error;
															if (!error) {
																_context4.n = 2;
																break;
															}
															throw error;
														case 2:
															return _context4.a(2, value);
													}
											},
											_callee4,
											this,
										);
									}),
								);
								function get(_x) {
									return _get.apply(this, arguments);
								}
								return get;
							})(),
						},
						{
							key: "destroy",
							value: function destroy() {
								let _this$frame$parentNod;
								debug("Destroying Postmate instance");
								window.removeEventListener("message", this.dispatcher, false);
								(_this$frame$parentNod = this.frame.parentNode) === null ||
									_this$frame$parentNod === void 0 ||
									_this$frame$parentNod.removeChild(this.frame);
							},
						},
					]);
				})(emittery__WEBPACK_IMPORTED_MODULE_2___default());
				/**
				 * Takes a URL and returns the origin
				 * TODO how about using URL? what is expected of this?
				 */
				/**
				 * The maximum number of attempts to send a handshake request to the parent
				 */
				_defineProperty(ParentAPI, "maxHandshakeRequests", 5);

				function resolveOrigin(url) {
					const a = document.createElement("a");
					a.href = url;
					const protocol =
						a.protocol.length > 4 ? a.protocol : window.location.protocol;
					const host = a.host.length
						? a.port === "80" || a.port === "443"
							? a.hostname
							: a.host
						: window.location.host;
					return a.origin || "".concat(protocol, "//").concat(host);
				}
				function timeout(ms) {
					return new Promise((_resolve, reject) => setTimeout(reject, ms));
				}

				/***/
			},

			/***/ "./src/constants.ts" /*!**************************!*\
  !*** ./src/constants.ts ***!
  \**************************/(
				__unused_webpack_module,
				__webpack_exports__,
				__webpack_require__,
			) {
				__webpack_require__.r(__webpack_exports__);
				/* harmony export */ __webpack_require__.d(__webpack_exports__, {
					/* harmony export */ CHILD_EMIT: () => /* binding */ CHILD_EMIT,
					/* harmony export */ GET_REQUEST: () => /* binding */ GET_REQUEST,
					/* harmony export */ GET_RESPONSE: () => /* binding */ GET_RESPONSE,
					/* harmony export */ HANDHSAKE_START: () =>
						/* binding */ HANDHSAKE_START,
					/* harmony export */ HANDSHAKE_REPLY: () =>
						/* binding */ HANDSHAKE_REPLY,
					/* harmony export */ MESSAGE_TYPE: () => /* binding */ MESSAGE_TYPE,
					/* harmony export */ PARENT_EMIT: () => /* binding */ PARENT_EMIT,
					/* harmony export */
				});
				const MESSAGE_TYPE = "application/x-ibridge-v1+json";
				const HANDHSAKE_START = "handshake";
				const HANDSHAKE_REPLY = "handshake-reply";
				const PARENT_EMIT = "parent-emit";
				const CHILD_EMIT = "child-emit";
				const GET_REQUEST = "get-request";
				const GET_RESPONSE = "get-response";

				/***/
			},

			/***/ "./src/events.ts" /*!***********************!*\
  !*** ./src/events.ts ***!
  \***********************/(
				__unused_webpack_module,
				__webpack_exports__,
				__webpack_require__,
			) {
				__webpack_require__.r(__webpack_exports__);
				/* harmony export */ __webpack_require__.d(__webpack_exports__, {
					/* harmony export */ createChildEmit: () =>
						/* binding */ createChildEmit,
					/* harmony export */ createParentEmit: () =>
						/* binding */ createParentEmit,
					/* harmony export */ getResponse: () => /* binding */ getResponse,
					/* harmony export */
				});
				/* harmony import */ const _constants__WEBPACK_IMPORTED_MODULE_0__ =
					__webpack_require__(/*! ./constants */ "./src/constants.ts");

				function getResponse(id) {
					return ""
						.concat(_constants__WEBPACK_IMPORTED_MODULE_0__.GET_RESPONSE, "/")
						.concat(id);
				}
				function createChildEmit(eventName, data) {
					return {
						type: _constants__WEBPACK_IMPORTED_MODULE_0__.MESSAGE_TYPE,
						kind: _constants__WEBPACK_IMPORTED_MODULE_0__.CHILD_EMIT,
						eventName: eventName,
						data: data,
					};
				}
				function createParentEmit(eventName, data) {
					return {
						type: _constants__WEBPACK_IMPORTED_MODULE_0__.MESSAGE_TYPE,
						kind: _constants__WEBPACK_IMPORTED_MODULE_0__.PARENT_EMIT,
						eventName: eventName,
						data: data,
					};
				}

				/***/
			},

			/***/ "./src/isValidEvent.ts" /*!*****************************!*\
  !*** ./src/isValidEvent.ts ***!
  \*****************************/(
				__unused_webpack_module,
				__webpack_exports__,
				__webpack_require__,
			) {
				__webpack_require__.r(__webpack_exports__);
				/* harmony export */ __webpack_require__.d(__webpack_exports__, {
					/* harmony export */ default: () => /* binding */ isValidEvent,
					/* harmony export */
				});
				/* harmony import */ const _constants__WEBPACK_IMPORTED_MODULE_0__ =
					__webpack_require__(/*! ./constants */ "./src/constants.ts");

				/**
				 * Ensures that a message is safe to interpret
				 */
				function isValidEvent(event, allowedOrigin) {
					const validators = [
						() => event.origin === allowedOrigin,
						() => !!event.data,
						() => {
							let _event$data;
							return (
								((_event$data = event.data) === null || _event$data === void 0
									? void 0
									: _event$data.type) ===
								_constants__WEBPACK_IMPORTED_MODULE_0__.MESSAGE_TYPE
							);
						},
					];
					return validators.every((validator) => validator());
				}

				/***/
			},

			/******/
		};
		/************************************************************************/
		/******/ // The module cache
		/******/ const __webpack_module_cache__ = {};
		/******/
		/******/ // The require function
		/******/ function __webpack_require__(moduleId) {
			/******/ // Check if module is in cache
			/******/ const cachedModule = __webpack_module_cache__[moduleId];
			/******/ if (cachedModule !== undefined) {
				/******/ return cachedModule.exports;
				/******/
			}
			/******/ // Check if module exists (development only)
			/******/ if (__webpack_modules__[moduleId] === undefined) {
				/******/ const e = new Error(`Cannot find module '${moduleId}'`);
				/******/ e.code = "MODULE_NOT_FOUND";
				/******/ throw e;
				/******/
			}
			/******/ // Create a new module (and put it into the cache)
			/******/ const module = (__webpack_module_cache__[moduleId] = {
				/******/ // no module.id needed
				/******/ // no module.loaded needed
				/******/ exports: {},
				/******/
			});
			/******/
			/******/ // Execute the module function
			/******/ __webpack_modules__[moduleId](
				module,
				module.exports,
				__webpack_require__,
			);
			/******/
			/******/ // Return the exports of the module
			/******/ return module.exports;
			/******/
		}
		/******/
		/************************************************************************/
		/******/ /* webpack/runtime/compat get default export */
		/******/
		(() => {
			/******/ // getDefaultExport function for compatibility with non-harmony modules
			/******/ __webpack_require__.n = (module) => {
				/******/ const getter = module?.__esModule
					? /******/ () => module.default
					: /******/ () => module;
				/******/ __webpack_require__.d(getter, { a: getter });
				/******/ return getter;
				/******/
			};
			/******/
		})();
		/******/
		/******/ /* webpack/runtime/define property getters */
		/******/
		(() => {
			/******/ // define getter functions for harmony exports
			/******/ __webpack_require__.d = (exports, definition) => {
				/******/ for (const key in definition) {
					/******/ if (
						__webpack_require__.o(definition, key) &&
						!__webpack_require__.o(exports, key)
					) {
						/******/ Object.defineProperty(exports, key, {
							enumerable: true,
							get: definition[key],
						});
						/******/
					}
					/******/
				}
				/******/
			};
			/******/
		})();
		/******/
		/******/ /* webpack/runtime/global */
		/******/
		(() => {
			/******/ __webpack_require__.g = (function () {
				/******/ if (typeof globalThis === "object") return globalThis;
				/******/ try {
					/******/ return this || new Function("return this")();
					/******/
				} catch (e) {
					/******/ if (typeof window === "object") return window;
					/******/
				}
				/******/
			})();
			/******/
		})();
		/******/
		/******/ /* webpack/runtime/hasOwnProperty shorthand */
		/******/
		(() => {
			/******/ __webpack_require__.o = (obj, prop) => Object.hasOwn(obj, prop);
			/******/
		})();
		/******/
		/******/ /* webpack/runtime/make namespace object */
		/******/
		(() => {
			/******/ // define __esModule on exports
			/******/ __webpack_require__.r = (exports) => {
				/******/ if (typeof Symbol !== "undefined" && Symbol.toStringTag) {
					/******/ Object.defineProperty(exports, Symbol.toStringTag, {
						value: "Module",
					});
					/******/
				}
				/******/ Object.defineProperty(exports, "__esModule", { value: true });
				/******/
			};
			/******/
		})();
		/******/
		/************************************************************************/
		const __webpack_exports__ = {};
		// This entry needs to be wrapped in an IIFE because it needs to be in strict mode.
		(() => {
			/*!**********************!*\
  !*** ./src/index.ts ***!
  \**********************/
			__webpack_require__.r(__webpack_exports__);
			/* harmony export */ __webpack_require__.d(__webpack_exports__, {
				/* harmony export */ Child: () =>
					/* reexport safe */ _Child__WEBPACK_IMPORTED_MODULE_2__.default,
				/* harmony export */ Parent: () =>
					/* reexport safe */ _Parent__WEBPACK_IMPORTED_MODULE_1__.default,
				/* harmony export */ default: () => __WEBPACK_DEFAULT_EXPORT__,
				/* harmony export */
			});
			/* harmony import */ const regenerator_runtime_runtime_js__WEBPACK_IMPORTED_MODULE_0__ =
				__webpack_require__(
					/*! regenerator-runtime/runtime.js */ "./node_modules/regenerator-runtime/runtime.js",
				);
			/* harmony import */ const regenerator_runtime_runtime_js__WEBPACK_IMPORTED_MODULE_0___default =
				/*#__PURE__*/ __webpack_require__.n(
					regenerator_runtime_runtime_js__WEBPACK_IMPORTED_MODULE_0__,
				);
			/* harmony import */ const _Parent__WEBPACK_IMPORTED_MODULE_1__ =
				__webpack_require__(/*! ./Parent */ "./src/Parent.ts");
			/* harmony import */ const _Child__WEBPACK_IMPORTED_MODULE_2__ =
				__webpack_require__(/*! ./Child */ "./src/Child.ts");

			/* harmony default export */ const __WEBPACK_DEFAULT_EXPORT__ = {
				Parent: _Parent__WEBPACK_IMPORTED_MODULE_1__.default,
				Child: _Child__WEBPACK_IMPORTED_MODULE_2__.default,
			};
		})();

		/******/ return __webpack_exports__;
		/******/
	})();
});
//# sourceMappingURL=index.js.map
