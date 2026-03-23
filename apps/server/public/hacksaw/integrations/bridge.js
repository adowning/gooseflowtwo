// bridge.js
function n() {
	(this._userInteracted = !1),
		(this._configuredFeatureBuyItems = null),
		(this._ongoingRound = !1),
		(this._casinoChannel = hacksawCasino.PubSub.getChannel("casino")),
		(this._uiChannel = hacksawCasino.PubSub.getChannel("ui")),
		(this._targetWindow = window.parent),
		(this._domainOrigin = "*");
	for (
		let e = r.substr(window.location.search, 1, null),
			n = ((this._params = new c()), 0),
			t = new s("[&;]", "g").split(e);
		n < t.length;
	) {
		let a;
		let i;
		const o = t[n];
		let o = (++n, o.split("="));
		o.length < 2 ||
			((i = o.shift()),
			(a = this._params),
			(i = decodeURIComponent(i.split("+").join(" "))),
			(o = o.join("=")),
			(o = decodeURIComponent(o.split("+").join(" "))),
			(a.h[i] = o));
	}
	this.dispatchEvent({
		eventType: "onIntegrateReady",
	}),
		this.setupListener(),
		this.setupUserInteractionListener(),
		h.delay(l(this, this.subscribe), 1);
}

function l(e, n) {
	let t;
	return null == n
		? null
		: (null == n.__id__ && (n.__id__ = a.$haxeUID++),
			null == e.hx__closures__
				? (e.hx__closures__ = {})
				: (t = e.hx__closures__[n.__id__]),
			null == t && ((t = n.bind(e)), (e.hx__closures__[n.__id__] = t)),
			t);
}

a.$haxeUID |= 0;

n.main = () => {
	new n();
};

n.prototype = {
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
				this._uiChannel.subscribe("uiSetupComplete", (e) => {
					this._configuredFeatureBuyItems = e.featureBuyItems;
				}),
				this._casinoChannel.subscribe("gameStarted", (e) => {
					this.dispatchEvent({
						eventType: "onGameStarted",
					});
				}),
				this._casinoChannel.subscribe("roundStarted", (e) => {
					this.dispatchEvent({
						eventType: "onRoundStarted",
						eventData: e,
					});
				}),
				this._casinoChannel.subscribe("roundEnded", (e) => {
					(this._ongoingRound = !1),
						this.dispatchEvent({
							eventType: "onRoundEnded",
							eventData: e,
						});
				}),
				this._casinoChannel.subscribe("popEvent", (e) => {
					this.dispatchEvent({
						eventType: "onNextEvent",
						eventData: e,
					});
				}),
				this._uiChannel.subscribe("balanceUpdated", (e) => {
					this.dispatchEvent({
						eventType: "onBalanceUpdated",
						eventData: e,
					});
				}),
				this._uiChannel.subscribe("updateBetAmount", (e) => {
					(e = e.bet),
						(e = {
							amount: u.toString(e),
						});
					this.dispatchEvent({
						eventType: "onUpdateBetAmount",
						eventData: e,
					});
				}),
				this._casinoChannel.subscribe("gameLoaded", (e) => {
					this.dispatchEvent({
						eventType: "onGameLoaded",
					});
					try {
						const n = window.localStorage.getItem("soundOn");
					} catch (e) {
						n = "";
					}
					(null != n && "true" !== n) ||
						this.dispatchEvent({
							eventType: "onSoundToggle",
							eventData: {
								soundOn: !0,
							},
						});
				}),
				this._casinoChannel.subscribe("enableGame", (e) => {
					this.dispatchEvent({
						eventType: "onGameEnabled",
					});
				}),
				this._casinoChannel.subscribe("disableGame", (e) => {
					this.dispatchEvent({
						eventType: "onGameDisabled",
					});
				}),
				this._casinoChannel.subscribe("betAccepted", (e) => {
					this._ongoingRound ||
						((this._ongoingRound = !0),
						this.dispatchEvent({
							eventType: "onBetAccepted",
						}));
				}),
				this._casinoChannel.subscribe("betDeclined", (e) => {
					e = {
						statusCode: e.rawResponse.statusCode,
						statusMessage: e.rawResponse.statusMessage,
					};
					this.dispatchEvent({
						eventType: "onBetDeclined",
						eventData: e,
					});
				}),
				this._casinoChannel.subscribe("dialogShown", (e) => {
					this.dispatchEvent({
						eventType: "onDialogShown",
						eventData: {
							identifier: e.identifier,
						},
					});
				}),
				this._casinoChannel.subscribe("dialogClosed", (e) => {
					this.dispatchEvent({
						eventType: "onDialogClosed",
						eventData: {
							identifier: e.identifier,
						},
					});
				}),
				this._casinoChannel.subscribe("featureRoundStarted", (e) => {
					this.dispatchEvent({
						eventType: "onFeatureRoundStarted",
					});
				}),
				this._casinoChannel.subscribe("featureRoundCompleted", (e) => {
					(e = e.winAmount),
						(e = {
							winAmount: null != e ? u.toString(e) : null,
						});
					this.dispatchEvent({
						eventType: "onFeatureRoundCompleted",
						eventData: e,
					});
				}),
				this._uiChannel.subscribe("featureEnter", (n) => {
					const e = this._configuredFeatureBuyItems;
					const e = {
						bonusName:
							null != e
								? i.find(e, (e) => e.bonusGameId === n.featureName).name
								: null,
						featureName: n.featureName,
					};
					this.dispatchEvent({
						eventType: "onBonusFeatureWon",
						eventData: e,
					});
				}),
				this._uiChannel.subscribe("featureExit", (e) => {
					this.dispatchEvent({
						eventType: "onBonusFeatureComplete",
					});
				}),
				this._uiChannel.subscribe("enableSound", (e) => {
					this.dispatchEvent({
						eventType: "onSoundToggle",
						eventData: {
							soundOn: !0,
						},
					});
				}),
				this._uiChannel.subscribe("muteSound", (e) => {
					this.dispatchEvent({
						eventType: "onSoundToggle",
						eventData: {
							soundOn: !1,
						},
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
							"api" === e.navigateAction ||
							"(api)" === e.navigateAction)
					)
						if (null == e.sourceAction)
							this.dispatchEvent({
								eventType: "onLobbyNavigation",
								eventData: e,
							});
						else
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
									const n =
										null != e.sourceReason && "historyAnchor" === e.sourceReason
											? "Ribbon"
											: "RealityCheck";
									this.dispatchEvent({
										eventType: "onHistoryNavigation",
										eventData: {
											reason: n,
											target: e.url,
										},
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
						null == e.navigateAction ||
							("back" !== e.navigateAction && "(back)" !== e.navigateAction) ||
							h.delay(() => {
								window.history.go(-1);
							}, 500);
				}))
			: ((this._casinoChannel = hacksawCasino.PubSub.getChannel("casino")),
				(this._uiChannel = hacksawCasino.PubSub.getChannel("ui")),
				h.delay(l(this, this.subscribe), 1));
	},
	setupListener: function () {
		window.addEventListener("message", l(this, this.handleReceivedMessage), !1);
	},
	setupUserInteractionListener: function () {
		for (
			let i = ["click", "touchstart", "keydown"],
				o = (e) => {
					if (!this._userInteracted) {
						(this._userInteracted = !0),
							this.dispatchEvent({
								eventType: "onUserInteracted",
							});
						for (let n = 0; n < i.length; ) {
							const t = i[n];
							++n, window.document.removeEventListener(t, o);
						}
					}
				},
				e = 0;
			e < i.length;
		) {
			const n = i[e];
			++e, window.document.addEventListener(n, o);
		}
	},
	dispatchEvent: function (e) {
		console.log("Hacksaw: dispatch message", e, this._domainOrigin),
			this._targetWindow.postMessage(e, this._domainOrigin);
	},
	handleReceivedMessage: function (e) {
		"clickScreen" !== e.data.actionType &&
			"replayManagerEventRelay" !== e.data.actionType &&
			console.log("Hacksaw: receive message", e);
		let n;
		const t = e.data;
		switch (t.actionType) {
			case "customNavigateTo": {
				const a = new s("^(http|https):", "");
				const i = t.actionData.navValue;
				a.match(i)
					? t.actionData.top
						? (window.top.location.href = i)
						: t.actionData.parent
							? (window.parent.location.href = i)
							: (window.location.href = i)
					: "reload" === t.actionData.navValue
						? window.location.reload()
						: "" === window.document.referrer
							? window.close()
							: window.history.back();
				break;
			}
			case "disableGame":
				this._casinoChannel.publish("disableGame");
				break;
			case "disableSuperTurbo":
				this._uiChannel.publish("disableSuperTurbo");
				break;
			case "disableTurbo":
				this._uiChannel.publish("disableTurbo");
				break;
			case "enableGame":
				this._casinoChannel.publish("enableGame");
				break;
			case "enableSuperTurbo":
				this._uiChannel.publish("enableSuperTurbo");
				break;
			case "enableTurbo":
				this._uiChannel.publish("enableTurbo");
				break;
			case "navigateTo":
				window.parent.location.href = t.actionData.url;
				break;
			case "placeBet":
				this._uiChannel.publish("triggerPlaceBetExternally");
				break;
			case "replayManagerEventRelay":
				"2" === this._params.h.backend &&
					((a = t.actionData.pubsubChannel),
					(i =
						null != (i = null != (i = t.actionData) ? i.data : null) ? i : {}),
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
						n = {
							action: t.actionData.action,
						};
						break;
					case "fromValue":
						n = {
							action: t.actionData.action,
							value: t.actionData.amount,
						};
						break;
					case "index":
						n = {
							action: t.actionData.action,
							value: t.actionData.index,
						};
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
};
