import { assert } from "assertcheck";

const NAMED_COLORS = new Set(
  (
    "aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue " +
    "blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson " +
    "cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen " +
    "darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey " +
    "darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite " +
    "forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink " +
    "indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral " +
    "lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen " +
    "lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta " +
    "maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue " +
    "mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite " +
    "navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred " +
    "papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown " +
    "salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen " +
    "steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen " +
    "transparent currentcolor"
  ).split(" "),
);

const ALLOWED_SCHEMES = new Set(["http", "https", "mailto", "tel"]);

export function isSafeLinkUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  assert.string(value, "Link URL must be a string");
  if (value.length === 0 || value !== value.trim()) return false;
  for (const char of value) {
    const code = char.codePointAt(0) ?? -1;
    if (code <= 0x20 || code === 0x7f) return false;
  }
  if (value.includes("\\")) return false;
  if (value.startsWith("#")) return true;
  if (value.startsWith("/")) return !value.startsWith("//");
  const scheme = /^([a-zA-Z][a-zA-Z0-9+.-]*):/u.exec(value);
  if (scheme) return ALLOWED_SCHEMES.has((scheme[1] ?? "").toLowerCase());
  return !value.includes(":");
}

export function isSafeCssColor(value: unknown): value is string {
  if (typeof value !== "string") return false;
  assert.string(value, "CSS colour must be a string");
  if (value.length === 0 || value !== value.trim()) return false;
  if (/[;{}<>"'\\]/u.test(value)) return false;
  if (/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/u.test(value)) {
    return true;
  }
  if (NAMED_COLORS.has(value.toLowerCase())) return true;
  const functional = /^(rgb|rgba|hsl|hsla)\(([^()]*)\)$/iu.exec(value);
  if (!functional) return false;
  const inner = functional[2] ?? "";
  if (!inner.includes(",") && !inner.includes(" ")) return false;
  const tokens = inner.split(/[\s,]+/u).filter((token) => token.length > 0);
  if (tokens.length === 0) return false;
  return tokens.every(
    (token) => /^-?\d+(?:\.\d+)?(deg|grad|rad|turn|%)?$/iu.test(token) || token === "/",
  );
}
