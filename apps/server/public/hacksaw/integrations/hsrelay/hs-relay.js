!((a) => {
	function e(e, n) {
		var t,
			a = Object.create(e);
		for (t in n) a[t] = n[t];
		return (
			n.toString !== Object.prototype.toString && (a.toString = n.toString), a
		);
	}
	function s(e, n) {
		this.r = new RegExp(e, n.split("u").join(""));
	}
	function u() {}
	function n() {
		(this._availableGameSettings = { turbo: !1, superTurbo: !1 }),
			(this._superTurboEnabled = !1),
			(this._turboEnabled = !1),
			(this._userInteracted = !1),
			(this._configuredFeatureBuyItems = null),
			(this._ongoingRound = !1),
			(this._casinoChannel = hacksawCasino.PubSub.getChannel("casino")),
			(this._uiChannel = hacksawCasino.PubSub.getChannel("ui")),
			(this._targetWindow = window.parent),
			(this._domainOrigin = "*");
		for (
			var e = u.substr(window.location.search, 1, null),
				n = ((this._params = new c()), 0),
				t = new s("[&;]", "g").split(e);
			n < t.length;
		) {
			var a,
				i,
				o = t[n],
				o = (++n, o.split("="));
			o.length < 2 ||
				((i = o.shift()),
				(a = this._params),
				(i = decodeURIComponent(i.split("+").join(" "))),
				(o = o.join("=")),
				(o = decodeURIComponent(o.split("+").join(" "))),
				(a.h[i] = o));
		}
		this.dispatchEvent({ eventType: "onIntegrateReady" }),
			this.setupListener(),
			this.setupUserInteractionListener(),
			l.delay(h(this, this.subscribe), 1);
	}
	function d(e, n, t) {
		Error.call(this, e),
			(this.message = e),
			(this.__previousException = n),
			(this.__nativeException = null != t ? t : this);
	}
	(s.prototype = {
		match: function (e) {
			return (
				this.r.global && (this.r.lastIndex = 0),
				(this.r.m = this.r.exec(e)),
				(this.r.s = e),
				null != this.r.m
			);
		},
		split: function (e) {
			var n = "#__delim__#";
			return e.replace(this.r, n).split(n);
		},
	}),
		(u.substr = (e, n, t) => {
			if (null == t) t = e.length;
			else if (t < 0) {
				if (0 != n) return "";
				t = e.length + t;
			}
			return e.substr(n, t);
		}),
		(u.now = () => Date.now()),
		(n.main = () => {
			new n();
		}),
		(n.prototype = {
			subscribe: function () {
				null != this._casinoChannel && null != this._uiChannel
					? (this._casinoChannel.subscribe("preloaderProgress", (e) => {
							this.dispatchEvent({
								eventType: "onPreloaderProgress",
								eventData: e,
							});
						}),
						this._casinoChannel.subscribe("initData", (e) => {
							this._casinoChannel.publish("externalPmInited", {
								pmNavigation: !0,
							});
							e = {
								betLevels: e.betLevels,
								channel: e.channel,
								currency: e.currency,
								gameId: e.gameId,
								jurisdiction: e.jurisdiction,
								language: e.language,
								playerId: e.playerId,
								sessionUuid: e.sessionUuid,
								dependencyVersions: e.dependencyVersions,
							};
							this.dispatchEvent({
								eventType: "onIntegrateInitData",
								eventData: e,
							});
						}),
						this._uiChannel.subscribe("setupUi", (e) => {
							(this._availableGameSettings.turbo = !e.disabledTurbo),
								(this._availableGameSettings.superTurbo =
									!e.disabledSuperTurbo);
						}),
						this._uiChannel.subscribe("enableTurbo", (e) => {
							(this._turboEnabled = !0), (this._superTurboEnabled = !1);
						}),
						this._uiChannel.subscribe("disableTurbo", (e) => {
							this._turboEnabled = !1;
						}),
						this._uiChannel.subscribe("enableSuperTurbo", (e) => {
							(this._superTurboEnabled = !0), (this._turboEnabled = !1);
						}),
						this._uiChannel.subscribe("disableSuperTurbo", (e) => {
							this._superTurboEnabled = !1;
						}),
						this._uiChannel.subscribe("uiSetupComplete", (e) => {
							this._configuredFeatureBuyItems = e.featureBuyItems;
						}),
						this._casinoChannel.subscribe("gameStarted", (e) => {
							this.dispatchEvent({
								eventType: "onGameStarted",
								eventData: this._availableGameSettings,
							});
						}),
						this._casinoChannel.subscribe("roundStarted", (e) => {
							this.dispatchEvent({ eventType: "onRoundStarted", eventData: e });
						}),
						this._casinoChannel.subscribe("roundEnded", (e) => {
							(this._ongoingRound = !1),
								this.dispatchEvent({ eventType: "onRoundEnded", eventData: e });
						}),
						this._casinoChannel.subscribe("popEvent", (e) => {
							this.dispatchEvent({ eventType: "onNextEvent", eventData: e });
						}),
						this._uiChannel.subscribe("balanceUpdated", (e) => {
							this.dispatchEvent({
								eventType: "onBalanceUpdated",
								eventData: e,
							});
						}),
						this._uiChannel.subscribe("updateBetAmount", (e) => {
							(e = e.bet), (e = { amount: r.toString(e) });
							this.dispatchEvent({
								eventType: "onUpdateBetAmount",
								eventData: e,
							});
						}),
						this._casinoChannel.subscribe("gameLoaded", (e) => {
							this.dispatchEvent({ eventType: "onGameLoaded" });
							try {
								var n = window.localStorage.getItem("soundOn");
							} catch (e) {
								n = "";
							}
							(null != n && "true" != n) ||
								this.dispatchEvent({
									eventType: "onSoundToggle",
									eventData: { soundOn: !0 },
								});
						}),
						this._casinoChannel.subscribe("enableGame", (e) => {
							this.dispatchEvent({ eventType: "onGameEnabled" });
						}),
						this._casinoChannel.subscribe("disableGame", (e) => {
							this.dispatchEvent({ eventType: "onGameDisabled" });
						}),
						this._casinoChannel.subscribe("betAccepted", (e) => {
							this._ongoingRound ||
								((this._ongoingRound = !0),
								this.dispatchEvent({ eventType: "onBetAccepted" }));
						}),
						this._casinoChannel.subscribe("betDeclined", (e) => {
							e = {
								statusCode: e.rawResponse.statusCode,
								statusMessage: e.rawResponse.statusMessage,
							};
							this.dispatchEvent({ eventType: "onBetDeclined", eventData: e });
						}),
						this._casinoChannel.subscribe("dialogShown", (e) => {
							this.dispatchEvent({
								eventType: "onDialogShown",
								eventData: { identifier: e.identifier },
							});
						}),
						this._casinoChannel.subscribe("dialogClosed", (e) => {
							this.dispatchEvent({
								eventType: "onDialogClosed",
								eventData: { identifier: e.identifier },
							});
						}),
						this._casinoChannel.subscribe("featureRoundStarted", (e) => {
							this.dispatchEvent({ eventType: "onFeatureRoundStarted" });
						}),
						this._casinoChannel.subscribe("featureRoundCompleted", (e) => {
							(e = e.winAmount),
								(e = { winAmount: null != e ? r.toString(e) : null });
							this.dispatchEvent({
								eventType: "onFeatureRoundCompleted",
								eventData: e,
							});
						}),
						this._uiChannel.subscribe("featureEnter", (n) => {
							var e = this._configuredFeatureBuyItems,
								t =
									null != e
										? i.find(e, (e) => e.bonusGameId == n.featureName)
										: null,
								t = {
									bonusName:
										null != (e = null != t ? t.name : null) ? e : "unknown",
									featureName: null != n ? n.featureName : null,
								};
							this.dispatchEvent({
								eventType: "onBonusFeatureWon",
								eventData: t,
							}),
								null ==
									window.document.getElementById("TurboBaseGameToggler") &&
									(this._turboEnabled
										? l.delay(() => {
												this.clickElement("TurboToggle");
											}, 200)
										: this._superTurboEnabled &&
											l.delay(() => {
												this.clickElement("SuperTurboToggle");
											}, 200));
						}),
						this._uiChannel.subscribe("featureExit", (e) => {
							this.dispatchEvent({ eventType: "onBonusFeatureComplete" });
						}),
						this._uiChannel.subscribe("enableSound", (e) => {
							this.dispatchEvent({
								eventType: "onSoundToggle",
								eventData: { soundOn: !0 },
							});
						}),
						this._uiChannel.subscribe("muteSound", (e) => {
							this.dispatchEvent({
								eventType: "onSoundToggle",
								eventData: { soundOn: !1 },
							});
						}),
						this._uiChannel.subscribe("lobbyNavigation", (e) => {
							this.dispatchEvent({
								eventType: "onLobbyNavigation",
								eventData: e,
							});
						}),
						this._uiChannel.subscribe("externalPmNavigateTo", (e) => {
							if (
								(console.log("Hacksaw: external navigate", e),
								null == e.navigateAction ||
									"api" == e.navigateAction ||
									"(api)" == e.navigateAction)
							)
								if (null != e.sourceAction)
									switch (e.sourceAction) {
										case "cashier":
											this.dispatchEvent({
												eventType: "onCashierNavigation",
												eventData: {
													reason: "InsufficientFunds",
													target: e.url,
												},
											});
											break;
										case "history": {
											var n =
												null != e.sourceReason &&
												"historyAnchor" == e.sourceReason
													? "Ribbon"
													: "RealityCheck";
											this.dispatchEvent({
												eventType: "onHistoryNavigation",
												eventData: { reason: n, target: e.url },
											});
											break;
										}
										case "lobby":
											this.dispatchEvent({
												eventType: "onLobbyNavigation",
												eventData: e,
											});
									}
								else
									this.dispatchEvent({
										eventType: "onLobbyNavigation",
										eventData: e,
									});
							else
								null == e.navigateAction ||
									("back" != e.navigateAction &&
										"(back)" != e.navigateAction) ||
									l.delay(() => {
										window.history.go(-1);
									}, 500);
						}))
					: ((this._casinoChannel = hacksawCasino.PubSub.getChannel("casino")),
						(this._uiChannel = hacksawCasino.PubSub.getChannel("ui")),
						l.delay(h(this, this.subscribe), 1));
			},
			setupListener: function () {
				window.addEventListener(
					"message",
					h(this, this.handleReceivedMessage),
					!1,
				);
			},
			setupUserInteractionListener: function () {
				for (
					var i = ["click", "touchstart", "keydown"],
						o = (e) => {
							if (!this._userInteracted) {
								(this._userInteracted = !0),
									this.dispatchEvent({ eventType: "onUserInteracted" });
								for (var n = 0; n < i.length; ) {
									var t = i[n];
									++n, window.document.removeEventListener(t, o);
								}
							}
						},
						e = 0;
					e < i.length;
				) {
					var n = i[e];
					++e, window.document.addEventListener(n, o);
				}
			},
			dispatchEvent: function (e) {
				console.log("Hacksaw: dispatch message", e, this._domainOrigin),
					this._targetWindow.postMessage(e, this._domainOrigin);
			},
			clickElement: (e) => {
				e = window.document.getElementById(e);
				null != e && e.click();
			},
			handleReceivedMessage: function (e) {
				"clickScreen" != e.data.actionType &&
					"replayManagerEventRelay" != e.data.actionType &&
					console.log("Hacksaw: receive message", e, this._domainOrigin);
				var n,
					t = e.data;
				switch (t.actionType) {
					case "customNavigateTo": {
						var a = new s("^(http|https):", ""),
							i = t.actionData.navValue;
						a.match(i)
							? t.actionData.top
								? (window.top.location.href = i)
								: t.actionData.parent
									? (window.parent.location.href = i)
									: (window.location.href = i)
							: "reload" == t.actionData.navValue
								? window.location.reload()
								: "" == window.document.referrer
									? window.close()
									: window.history.back();
						break;
					}
					case "disableGame":
						this._casinoChannel.publish("disableGame");
						break;
					case "disableSuperTurbo":
						this._superTurboEnabled && this.clickElement("SuperTurboToggle");
						break;
					case "disableTurbo":
						this._turboEnabled && this.clickElement("TurboToggle");
						break;
					case "enableGame":
						this._casinoChannel.publish("enableGame");
						break;
					case "enableSuperTurbo":
						this._superTurboEnabled || this.clickElement("SuperTurboToggle");
						break;
					case "enableTurbo":
						this._turboEnabled || this.clickElement("TurboToggle");
						break;
					case "navigateTo":
						window.parent.location.href = t.actionData.url;
						break;
					case "placeBet":
						this._uiChannel.publish("triggerPlaceBetExternally");
						break;
					case "replayManagerEventRelay":
						"2" == this._params.h.backend &&
							((a = t.actionData.pubsubChannel),
							(i =
								null != (i = null != (i = t.actionData) ? i.data : null)
									? i
									: {}),
							this._uiChannel.publish("replayManagerModeActive"),
							hacksawCasino.PubSub.getChannel(a).publish(
								t.actionData.eventName,
								i,
							));
						break;
					case "resetAutoplay":
						this._casinoChannel.publish("resetAutoplay");
						break;
					case "setBetAmount":
						switch (t.actionData.action) {
							case "decrease":
							case "increase":
								n = { action: t.actionData.action };
								break;
							case "fromValue":
								n = { action: t.actionData.action, value: t.actionData.amount };
								break;
							case "index":
								n = { action: t.actionData.action, value: t.actionData.index };
								break;
							default:
								n = null;
						}
						this._uiChannel.publish("changeBetLevel", n);
						break;
					case "showDialog":
						this._casinoChannel.publish("showDialogFromOperator", t.actionData);
						break;
					case "showDialogAdv":
						this._casinoChannel.publish("showDialog", t.actionData);
						break;
					case "showNotification":
						this._casinoChannel.publish("showNotification", t.actionData);
						break;
					case "stopAutoplay":
						this._uiChannel.publish("stopAutoplay");
						break;
					case "toggleSound":
						this._uiChannel.publish("toggleSound", t.actionData);
						break;
					case "updateInGameBalance":
						this._casinoChannel.publish("updateInGameBalance");
						break;
					default:
						return;
				}
			},
		});
	(d.thrown = (e) =>
		e instanceof d ? e.get_native() : e instanceof Error ? e : new t(e)),
		(d.__super__ = Error),
		(d.prototype = e(Error.prototype, {
			get_native: function () {
				return this.__nativeException;
			},
		}));
	var b = {},
		r =
			((b.ucompare = (e, n) =>
				e < 0 ? (n < 0 ? (~n - ~e) | 0 : 1) : n < 0 ? -1 : (e - n) | 0),
			{}),
		p =
			((r.toString = (e) => {
				var n = 0;
				if (0 == (u = e).high && u.low == n) return "0";
				for (
					var t = "", e = !1, a = (u.high < 0 && (e = !0), new p(0, 10));
					;
				) {
					n = 0;
					if (0 == u.high && u.low == n) break;
					var i,
						o,
						s = r.divMod(u, a),
						u =
							s.modulus.high < 0
								? ((o = ~(i = s.modulus).high),
									0 == (i = (1 + ~i.low) | 0) && (o++, (o |= 0)),
									(t = i + t),
									(i = ~(o = s.quotient).high),
									0 == (o = (1 + ~o.low) | 0) && (i++, (i |= 0)),
									new p(i, o))
								: ((t = s.modulus.low + t), s.quotient);
				}
				return (t = e ? "-" + t : t);
			}),
			(r.divMod = (e, n) => {
				if (0 == n.high)
					switch (n.low) {
						case 0:
							throw d.thrown("divide by zero");
						case 1:
							return { quotient: new p(e.high, e.low), modulus: new p(0, 0) };
					}
				var t = e.high < 0 != n.high < 0,
					a =
						e.high < 0
							? ((c = ~e.high),
								0 == (h = (1 + ~e.low) | 0) && (c++, (c |= 0)),
								new p(c, h))
							: new p(e.high, e.low);
				n.high < 0 &&
					((c = ~n.high),
					0 == (h = (1 + ~n.low) | 0) && (c++, (c |= 0)),
					(n = new p(c, h)));
				for (var i = new p(0, 0), o = new p(0, 1); !(n.high < 0); ) {
					var s =
							0 != (l = b.ucompare(n.high, a.high))
								? l
								: b.ucompare(n.low, a.low),
						u = 1,
						r =
							((n =
								0 == (u &= 63)
									? new p(n.high, n.low)
									: u < 32
										? new p((n.high << u) | (n.low >>> (32 - u)), n.low << u)
										: new p(n.low << (u - 32), 0)),
							1),
						o =
							0 == (r &= 63)
								? new p(o.high, o.low)
								: r < 32
									? new p((o.high << r) | (o.low >>> (32 - r)), o.low << r)
									: new p(o.low << (r - 32), 0);
					if (0 <= s) break;
				}
				for (;;) {
					if (0 == o.high && 0 == o.low) break;
					0 <=
						(0 != (l = b.ucompare(a.high, n.high))
							? l
							: b.ucompare(a.low, n.low)) &&
						((i = new p(i.high | o.high, i.low | o.low)),
						(c = (a.high - n.high) | 0),
						(h = (a.low - n.low) | 0),
						b.ucompare(a.low, n.low) < 0 && (c--, (c |= 0)),
						(a = new p(c, h)));
					var l,
						c,
						h,
						u = 1,
						r =
							((o =
								0 == (u &= 63)
									? new p(o.high, o.low)
									: u < 32
										? new p(o.high >>> u, (o.high << (32 - u)) | (o.low >>> u))
										: new p(0, o.high >>> (u - 32))),
							1);
					n =
						0 == (r &= 63)
							? new p(n.high, n.low)
							: r < 32
								? new p(n.high >>> r, (n.high << (32 - r)) | (n.low >>> r))
								: new p(0, n.high >>> (r - 32));
				}
				return (
					t &&
						((c = ~i.high),
						0 == (h = (1 + ~i.low) | 0) && (c++, (c |= 0)),
						(i = new p(c, h))),
					e.high < 0 &&
						((c = ~a.high),
						0 == (h = (1 + ~a.low) | 0) && (c++, (c |= 0)),
						(a = new p(c, h))),
					{ quotient: i, modulus: a }
				);
			}),
			function (e, n) {
				(this.high = e), (this.low = n);
			}),
		l = function (e) {
			this.id = setInterval(() => {
				this.run();
			}, e);
		},
		t =
			((l.delay = (e, n) => {
				var t = new l(n);
				return (
					(t.run = () => {
						t.stop(), e();
					}),
					t
				);
			}),
			(l.prototype = {
				stop: function () {
					null != this.id && (clearInterval(this.id), (this.id = null));
				},
				run: () => {},
			}),
			function (e, n, t) {
				d.call(this, String(e), n, t), (this.value = e);
			}),
		c =
			((t.__super__ = d),
			(t.prototype = e(d.prototype, {})),
			function () {
				this.h = Object.create(null);
			}),
		i = () => {};
	function h(e, n) {
		var t;
		return null == n
			? null
			: (null == n.__id__ && (n.__id__ = a.$haxeUID++),
				null == e.hx__closures__
					? (e.hx__closures__ = {})
					: (t = e.hx__closures__[n.__id__]),
				null == t && ((t = n.bind(e)), (e.hx__closures__[n.__id__] = t)),
				t);
	}
	(i.find = (e, n) => {
		for (var t = 0, a = e; t < a.length; ) {
			var i = a[t++];
			if (n(i)) return i;
		}
		return null;
	}),
		(a.$haxeUID |= 0),
		"undefined" != typeof performance &&
			"function" == typeof performance.now &&
			(u.now = performance.now.bind(performance)),
		n.main();
})(
	"undefined" != typeof window
		? window
		: "undefined" != typeof global
			? global
			: "undefined" != typeof self
				? self
				: this,
);
