import { t as K } from "./dist.js";
// src/lib/blocks.ts
function segmentText(segments) {
	return segments.map((segment) => segment.text).join("");
}
function textToSegments(text) {
	return text.length === 0 ? [] : [{ text }];
}
function isHeadingLevel(value) {
	return Number.isInteger(value) && value >= 1 && value <= 6;
}
// src/lib/segments.ts
var NAMED_COLORS = new Set("aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen transparent currentcolor".split(" "));
var ALLOWED_SCHEMES = /* @__PURE__ */ new Set([
	"http",
	"https",
	"mailto",
	"tel"
]);
function isSafeLinkUrl(value) {
	if (typeof value !== "string") return false;
	K.string(value, "Link URL must be a string");
	if (value.length === 0 || value !== value.trim()) return false;
	for (const char of value) {
		const code = char.codePointAt(0) ?? -1;
		if (code <= 32 || code === 127) return false;
	}
	if (value.includes("\\")) return false;
	if (value.startsWith("#")) return true;
	if (value.startsWith("/")) return !value.startsWith("//");
	const scheme = /^([a-zA-Z][a-zA-Z0-9+.-]*):/u.exec(value);
	if (scheme) return ALLOWED_SCHEMES.has((scheme[1] ?? "").toLowerCase());
	return !value.includes(":");
}
function isSafeCssColor(value) {
	if (typeof value !== "string") return false;
	K.string(value, "CSS colour must be a string");
	if (value.length === 0 || value !== value.trim()) return false;
	if (/[;{}<>"'\\]/u.test(value)) return false;
	if (/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/u.test(value)) return true;
	if (NAMED_COLORS.has(value.toLowerCase())) return true;
	const functional = /^(rgb|rgba|hsl|hsla)\(([^()]*)\)$/iu.exec(value);
	if (!functional) return false;
	const inner = functional[2] ?? "";
	if (!inner.includes(",") && !inner.includes(" ")) return false;
	const tokens = inner.split(/[\s,]+/u).filter((token) => token.length > 0);
	if (tokens.length === 0) return false;
	return tokens.every((token) => /^-?\d+(?:\.\d+)?(deg|grad|rad|turn|%)?$/iu.test(token) || token === "/");
}
// src/lib/markdown.ts
function pushSegment(segments, text, state) {
	if (text.length === 0) return;
	const segment = { text };
	if (state.bold) segment.bold = true;
	if (state.italic) segment.italic = true;
	if (state.strike) segment.strike = true;
	if (state.code) segment.code = true;
	if (state.link) segment.link = state.link;
	if (state.color) segment.color = state.color;
	if (state.background) segment.background = state.background;
	const last = segments.at(-1);
	if (last && last.bold === segment.bold && last.italic === segment.italic && last.strike === segment.strike && last.code === segment.code && last.link === segment.link && last.color === segment.color && last.background === segment.background) {
		last.text += text;
		return;
	}
	segments.push(segment);
}
function restoreState(state, saved) {
	for (const key of Object.keys(state)) delete state[key];
	Object.assign(state, saved);
}
var SPAN_OPEN = /^<span\s+style="([^"]*)"\s*>/u;
var STYLE_PROP = /(?:^|;)\s*(color|background-color)\s*:\s*([^;]+)/gu;
function parseSpanStyle(style) {
	const result = {};
	for (const match of style.matchAll(STYLE_PROP)) {
		const value = match[2]?.trim();
		if (!value || !isSafeCssColor(value)) continue;
		if (match[1] === "color") result.color = value;
		if (match[1] === "background-color") result.background = value;
	}
	return result;
}
function tryParseSpan(rest, segments, state, flush) {
	const spanMatch = SPAN_OPEN.exec(rest);
	if (!spanMatch) return -1;
	const closeIndex = rest.indexOf("</span>", spanMatch[0].length);
	if (closeIndex === -1) return -1;
	flush();
	const inner = rest.slice(spanMatch[0].length, closeIndex);
	const saved = { ...state };
	Object.assign(state, parseSpanStyle(spanMatch[1] ?? ""));
	pushSegment(segments, inner, state);
	restoreState(state, saved);
	return closeIndex + 7;
}
function tryParseLink(rest, segments, state, flush) {
	const linkMatch = /^\[([^\]]*)\]\(([^)\s]+)\)/u.exec(rest);
	if (!linkMatch) return -1;
	flush();
	if (isSafeLinkUrl(linkMatch[2])) {
		const saved = { ...state };
		state.link = linkMatch[2];
		pushSegment(segments, linkMatch[1] ?? "", state);
		restoreState(state, saved);
	} else pushSegment(segments, linkMatch[1] ?? "", state);
	return linkMatch[0].length;
}
/** Parses one line of inline markdown into segments. */
function parseInline(text) {
	K.string(text, "Inline markdown must be a string");
	const segments = [];
	const state = {};
	let buffer = "";
	const flush = () => {
		if (buffer.length > 0) {
			pushSegment(segments, buffer, state);
			buffer = "";
		}
	};
	let index = 0;
	while (index < text.length) {
		const rest = text.slice(index);
		const spanConsumed = tryParseSpan(rest, segments, state, flush);
		if (spanConsumed !== -1) {
			index += spanConsumed;
			continue;
		}
		if (rest.startsWith("**")) {
			flush();
			state.bold = !state.bold;
			index += 2;
			continue;
		}
		if (rest.startsWith("~~")) {
			flush();
			state.strike = !state.strike;
			index += 2;
			continue;
		}
		if (rest.startsWith("`")) {
			flush();
			state.code = !state.code;
			index += 1;
			continue;
		}
		if (rest.startsWith("*") || rest.startsWith("_")) {
			flush();
			state.italic = !state.italic;
			index += 1;
			continue;
		}
		if (rest.startsWith("[")) {
			const linkConsumed = tryParseLink(rest, segments, state, flush);
			if (linkConsumed !== -1) {
				index += linkConsumed;
				continue;
			}
		}
		buffer += rest[0];
		index += 1;
	}
	flush();
	return segments;
}
function escapePlainText(text) {
	return text.replace(/([\\`*_[\]~<>])/gu, "\\$1");
}
function segmentStyleParts(segment) {
	const parts = [];
	if (segment.color && isSafeCssColor(segment.color)) parts.push(`color: ${segment.color}`);
	if (segment.background && isSafeCssColor(segment.background)) parts.push(`background-color: ${segment.background}`);
	return parts;
}
function serializeSegment(segment) {
	let out = segment.code ? `\`${segment.text.replace(/`/gu, "\\`")}\`` : escapePlainText(segment.text);
	if (segment.link && isSafeLinkUrl(segment.link)) out = `[${out}](${segment.link})`;
	if (segment.strike) out = `~~${out}~~`;
	if (segment.italic) out = `*${out}*`;
	if (segment.bold) out = `**${out}**`;
	const styleParts = segmentStyleParts(segment);
	if (styleParts.length > 0) out = `<span style="${styleParts.join("; ")}">${out}</span>`;
	return out;
}
function serializeSegments(segments) {
	return segments.map(serializeSegment).join("");
}
function blockPlainText(block) {
	switch (block.type) {
		case "paragraph":
		case "quote":
		case "heading": return segmentText(block.segments);
		case "list":
		case "ordered-list": return block.items.map(segmentText).join("\n");
		case "task-list": return block.items.map((item) => segmentText(item.text)).join("\n");
		case "code": return block.text;
		case "table": return [...block.header.map(segmentText), ...block.rows.flatMap((row) => row.map(segmentText))].join("\n");
		case "image": return block.alt;
		case "divider": return "";
		default: throw new Error(`Unhandled block type: ${JSON.stringify(block)}`);
	}
}
export { isSafeCssColor as a, segmentText as c, serializeSegments as i, textToSegments as l, parseInline as n, isSafeLinkUrl as o, segmentStyleParts as r, isHeadingLevel as s, blockPlainText as t };

//# sourceMappingURL=markdown.js.map