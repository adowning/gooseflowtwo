// Utility to extend an object with properties from another, preserving custom toString if present
function extendObject(base, extensions) {
	let key;
	const result = Object.create(base);
	for (key in extensions) result[key] = extensions[key];
	if (extensions.toString !== Object.prototype.toString) {
		result.toString = extensions.toString;
	}
	return result;
}

// Simple RegExp wrapper for matching and splitting
function RegexWrapper(pattern, flags) {
	this.r = new RegExp(pattern, flags.split("u").join(""));
}

RegexWrapper.prototype = {
	match: function (str) {
		if (this.r.global) this.r.lastIndex = 0;
		this.r.m = this.r.exec(str);
		this.r.s = str;
		return this.r.m != null;
	},
	split: function (str) {
		const delimiter = "#__delim__#";
		return str.replace(this.r, delimiter).split(delimiter);
	},
};

// String and Date utilities
function StringUtils() {}

StringUtils.substr = (str, start, length) => {
	if (length == null) length = str.length;
	else if (length < 0) {
		if (start !== 0) return "";
		length = str.length + length;
	}
	return str.substr(start, length);
};

StringUtils.now = () => Date.now();

// Custom Error class with previous exception tracking
function CustomError(message, previous, nativeException) {
	Error.call(this, message);
	this.message = message;
	this.__previousException = previous;
	this.__nativeException = nativeException != null ? nativeException : this;
}

CustomError.thrown = (err) =>
	err instanceof CustomError
		? err.get_native()
		: err instanceof Error
			? err
			: new ValueError(err);

CustomError.__super__ = Error;

CustomError.prototype = extendObject(Error.prototype, {
	get_native: function () {
		return this.__nativeException;
	},
});

// Big integer math utilities
const bigIntUtils = {};

bigIntUtils.ucompare = (a, b) =>
	a < 0 ? (b < 0 ? (~b - ~a) | 0 : 1) : b < 0 ? -1 : (a - b) | 0;

const bigIntOps = {};

bigIntOps.toString = (num) => {
	let zero = 0;
	if (num.high === 0 && num.low === zero) return "0";
	let str = "";
	let isNegative = false;
	const divisor = new BigInt64(0, 10);
	if (num.high < 0) isNegative = true;
	while (true) {
		zero = 0;
		if (num.high === 0 && num.low === zero) break;
		const divModResult = bigIntOps.divMod(num, divisor);
		const mod = divModResult.modulus;
		const quot = divModResult.quotient;
		if (mod.high < 0) {
			let high = ~mod.high;
			let low = (1 + ~mod.low) | 0;
			if (low === 0) {
				high++;
				high |= 0;
			}
			str = low + str;
			high = ~quot.high;
			low = (1 + ~quot.low) | 0;
			if (low === 0) {
				high++;
				high |= 0;
			}
			num = new BigInt64(high, low);
		} else {
			str = mod.low + str;
			num = quot;
		}
	}
	return isNegative ? `-${str}` : str;
};

bigIntOps.divMod = (dividend, divisor) => {
	if (divisor.high === 0) {
		switch (divisor.low) {
			case 0:
				throw CustomError.thrown("divide by zero");
			case 1:
				return {
					quotient: new BigInt64(dividend.high, dividend.low),
					modulus: new BigInt64(0, 0),
				};
		}
	}
	const signsDifferent = dividend.high < 0 !== divisor.high < 0;
	let absDividend =
		dividend.high < 0
			? (() => {
					let high = ~dividend.high;
					const low = (1 + ~dividend.low) | 0;
					if (low === 0) {
						high++;
						high |= 0;
					}
					return new BigInt64(high, low);
				})()
			: new BigInt64(dividend.high, dividend.low);
	if (divisor.high < 0) {
		let high = ~divisor.high;
		const low = (1 + ~divisor.low) | 0;
		if (low === 0) {
			high++;
			high |= 0;
		}
		divisor = new BigInt64(high, low);
	}
	let quotient = new BigInt64(0, 0);
	let shift = new BigInt64(0, 1);
	while (!(divisor.high < 0)) {
		const cmp =
			bigIntUtils.ucompare(divisor.high, absDividend.high) !== 0
				? bigIntUtils.ucompare(divisor.high, absDividend.high)
				: bigIntUtils.ucompare(divisor.low, absDividend.low);
		let bits = 1;
		bits &= 63;
		divisor =
			bits === 0
				? new BigInt64(divisor.high, divisor.low)
				: bits < 32
					? new BigInt64(
							(divisor.high << bits) | (divisor.low >>> (32 - bits)),
							divisor.low << bits,
						)
					: new BigInt64(divisor.low << (bits - 32), 0);
		bits = 1;
		bits &= 63;
		shift =
			bits === 0
				? new BigInt64(shift.high, shift.low)
				: bits < 32
					? new BigInt64(
							(shift.high << bits) | (shift.low >>> (32 - bits)),
							shift.low << bits,
						)
					: new BigInt64(shift.low << (bits - 32), 0);
		if (cmp >= 0) break;
	}
	while (true) {
		if (shift.high === 0 && shift.low === 0) break;
		const cmp =
			bigIntUtils.ucompare(absDividend.high, divisor.high) !== 0
				? bigIntUtils.ucompare(absDividend.high, divisor.high)
				: bigIntUtils.ucompare(absDividend.low, divisor.low);
		if (cmp >= 0) {
			quotient = new BigInt64(
				quotient.high | shift.high,
				quotient.low | shift.low,
			);
			let high = (absDividend.high - divisor.high) | 0;
			const low = (absDividend.low - divisor.low) | 0;
			if (bigIntUtils.ucompare(absDividend.low, divisor.low) < 0) {
				high--;
				high |= 0;
			}
			absDividend = new BigInt64(high, low);
		}
		let bits = 1;
		bits &= 63;
		shift =
			bits === 0
				? new BigInt64(shift.high, shift.low)
				: bits < 32
					? new BigInt64(
							shift.high >>> bits,
							(shift.high << (32 - bits)) | (shift.low >>> bits),
						)
					: new BigInt64(0, shift.high >>> (bits - 32));
		bits = 1;
		bits &= 63;
		divisor =
			bits === 0
				? new BigInt64(divisor.high, divisor.low)
				: bits < 32
					? new BigInt64(
							divisor.high >>> bits,
							(divisor.high << (32 - bits)) | (divisor.low >>> bits),
						)
					: new BigInt64(0, divisor.high >>> (bits - 32));
	}
	if (signsDifferent) {
		let high = ~quotient.high;
		const low = (1 + ~quotient.low) | 0;
		if (low === 0) {
			high++;
			high |= 0;
		}
		quotient = new BigInt64(high, low);
	}
	if (dividend.high < 0) {
		let high = ~absDividend.high;
		const low = (1 + ~absDividend.low) | 0;
		if (low === 0) {
			high++;
			high |= 0;
		}
		absDividend = new BigInt64(high, low);
	}
	return { quotient: quotient, modulus: absDividend };
};

// 64-bit integer representation (high and low 32 bits)
function BigInt64(high, low) {
	this.high = high;
	this.low = low;
}

// Timer for delays and intervals
function Timer(interval) {
	this.id = setInterval(() => {
		this.run();
	}, interval);
}

Timer.delay = (callback, ms) => {
	const timer = new Timer(ms);
	timer.run = () => {
		timer.stop();
		callback();
	};
	return timer;
};

Timer.prototype = {
	stop: function () {
		if (this.id != null) {
			clearInterval(this.id);
			this.id = null;
		}
	},
	run: () => {}, // Override in instances
};

// Value-specific error subclass
function ValueError(value, previous, nativeException) {
	CustomError.call(this, String(value), previous, nativeException);
	this.value = value;
}

ValueError.__super__ = CustomError;

ValueError.prototype = extendObject(CustomError.prototype, {});

// Simple hash map using Object.create(null)
function HashMap() {
	this.h = Object.create(null);
}

// Utility to find first matching item in array
function ArrayUtils() {}

ArrayUtils.find = (arr, predicate) => {
	for (let i = 0, len = arr.length; i < len; i++) {
		if (predicate(arr[i])) return arr[i];
	}
	return null;
};

// Polyfill for performance.now if available
if (
	typeof performance !== "undefined" &&
	typeof performance.now === "function"
) {
	StringUtils.now = performance.now.bind(performance);
}
