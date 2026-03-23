// index.js
((a) => {
	// Assume utils.js and bridge.js are loaded before this
	n.main();
})(
	"undefined" !== typeof window
		? window
		: "undefined" !== typeof global
			? global
			: "undefined" !== typeof self
				? self
				: this,
);
