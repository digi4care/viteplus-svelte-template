import { describe, expect, it } from "vitest";
import { isSafeCssColor, isSafeLinkUrl } from "./segments";

describe("isSafeLinkUrl", () => {
  it("allows http, https, mailto, tel, fragments and relative URLs", () => {
    expect(isSafeLinkUrl("https://example.com/x?y=1")).toBe(true);
    expect(isSafeLinkUrl("http://example.com")).toBe(true);
    expect(isSafeLinkUrl("mailto:author@example.com")).toBe(true);
    expect(isSafeLinkUrl("tel:+31123456789")).toBe(true);
    expect(isSafeLinkUrl("#section")).toBe(true);
    expect(isSafeLinkUrl("/posts/1")).toBe(true);
    expect(isSafeLinkUrl("docs/page.md")).toBe(true);
    expect(isSafeLinkUrl("../up.md")).toBe(true);
  });

  it("rejects script and data URLs, protocol-relative URLs and control characters", () => {
    expect(isSafeLinkUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeLinkUrl("JaVaScRiPt:alert(1)")).toBe(false);
    expect(isSafeLinkUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
    expect(isSafeLinkUrl("//evil.example/x")).toBe(false);
    expect(isSafeLinkUrl("java\tscript:alert(1)")).toBe(false);
    expect(isSafeLinkUrl(" https://example.com")).toBe(false);
    expect(isSafeLinkUrl("")).toBe(false);
    expect(isSafeLinkUrl("vbscript:msgbox")).toBe(false);
  });
});

describe("isSafeCssColor", () => {
  it("allows hex, functional and named colours", () => {
    expect(isSafeCssColor("#b91c1c")).toBe(true);
    expect(isSafeCssColor("#fff")).toBe(true);
    expect(isSafeCssColor("#fef08aCC")).toBe(true);
    expect(isSafeCssColor("rgb(185, 28, 28)")).toBe(true);
    expect(isSafeCssColor("rgba(185, 28, 28, 0.5)")).toBe(true);
    expect(isSafeCssColor("hsl(0, 70%, 45%)")).toBe(true);
    expect(isSafeCssColor("red")).toBe(true);
    expect(isSafeCssColor("transparent")).toBe(true);
  });

  it("rejects injected properties and non-colour functions", () => {
    expect(isSafeCssColor("red; background-image: url(https://evil.example/x)")).toBe(false);
    expect(isSafeCssColor("red} </style>")).toBe(false);
    expect(isSafeCssColor("url(https://evil.example/x)")).toBe(false);
    expect(isSafeCssColor("expression(alert(1))")).toBe(false);
    expect(isSafeCssColor("rgb(1,2,3); color: blue")).toBe(false);
    expect(isSafeCssColor("not-a-colour")).toBe(false);
    expect(isSafeCssColor("")).toBe(false);
  });
});
