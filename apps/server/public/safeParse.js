/**
 * Safely parses a JSON string.
 * If parsing fails, returns the original string.
 * @param {string} str - The string to parse.
 * @returns {any} - The parsed object or the original string.
 */
function safeParse(str) {
	if (typeof str !== "string") {
		return str;
	}
	try {
		return JSON.parse(str);
	} catch (e) {
		return str;
	}
}
