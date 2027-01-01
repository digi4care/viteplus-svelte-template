# PR #18 recovery plan

Status: implemented and verified (see bottom). Findings from the PR #18 review (2026-12-31), in
severity order. Each item lists the fix, the guard that proves it, and the
verification gate. No finding is closed until its gate passes.

## 1. CI blocked: `ERR_PNPM_IGNORED_BUILDS` (blocking)

- Symptom: both CI jobs fail in `vp install`; `assertcheck@0.9.2` build script
  is unapproved. `vp check`, `vp test` (131/131) and `vp build` pass locally.
- Fix: approve/deny the build in `pnpm-workspace.yaml` via
  `pnpm approve-builds` (canonical pnpm 12 mechanism). Deny the
  `assertcheck` postinstall (it only installs agent skills; not needed in CI
  and untrusted lifecycle scripts should not run by default).
- Gate: `vp install` exits 0 from a clean `node_modules`; `vp check`,
  `vp test`, `vp build` green.

## 2. Stored XSS via link scheme (high)

- Symptom: `parseInline` accepts any URL, `isSegment` checks only the type,
  and the paper canvas renders `href={segment.link}` unvalidated.
- Fix: new shared `src/lib/segments.ts` with `isSafeLinkUrl` (only
  `http`/`https`/`mailto`/`tel`, fragments and relative/root-relative URLs;
  no `javascript:`/`data:`/protocol-relative/control characters).
  Enforce at parse (`parseInline` drops unsafe links, keeps the text),
  serialize (`serializeSegments` drops unsafe links), document validation
  (`isValidPostDocument` rejects unsafe segments), stored-document load
  (sanitize v5 documents on read), and in the editor (link application and
  render guard).
- Gate: unit tests for parser/serializer/validation with `javascript:`,
  `data:`, `//evil` and safe URLs.

## 3. ACP spawn: safety flags lost, full server env inherited (medium)

- Symptom: the `--no-tools`/`--no-extensions`/`--no-hooks`/`--no-skills`
  flags only apply when no command/args are given, but production always
  passes route command/args; both spawn sites inherit all of `process.env`.
- Fix: `ensureOmpSafetyArgs` re-applies the tool-free flags whenever the
  command basename is `omp` (explicit args are preserved, missing flags are
  appended). New `buildAcpEnv` starts from an allowlist of benign variables
  plus the route's own `env` (operator-configured per route), dropping
  dangerous keys (`PATH`, `LD_*`, `DYLD_*`, `NODE_OPTIONS`, `BASH_ENV`,
  `IFS`, …) and malformed keys. `shell: false` is explicit.
- Gate: unit tests for env allowlist/denylist and omp flag merging;
  `discoverRoute` and `AcpProposalWriter` both use `buildAcpEnv`.

## 4. Model / thinking / mode not forwarded (medium)

- Symptom: effective settings resolve only route + tone/guidelines; the
  writer sends no model selection in `session/new`.
- Fix: `resolveEffectiveAiSettings` also resolves `model`/`thinking`/`mode`
  (per-article override when `override` is on, else global; `model` falls
  back to the route's `model`). `AcpProposalWriter` sends `modelId` in
  `session/new` when set; thinking/mode have no universal ACP wire field, so
  they are passed as steering guidance in the prompt, like tone.
- Gate: cascade unit tests; fake-peer test proving `modelId` reaches
  `session/new` and thinking/mode reach the prompt.

## 5. Accept trusts client-supplied proposals; uneditable types no-op (low)

- Symptom: `proposal/accept` applies any well-formed client proposal guarded
  only by version/`beforeText`; changes to `table`/`divider`/`image` blocks
  silently do nothing while reporting success.
- Fix: server-side proposal store (`src/lib/server/ai/proposal-store.ts`):
  generation returns an opaque single-use `proposalId` (TTL 10 min, capped
  store); accept consumes it and re-validates version/`beforeText` against
  the stored proposal. Proposal service rejects non-editable block types
  early (400) and writer changes for them (502).
- Gate: store unit tests (single-use, expiry, unknown id); service tests;
  e2e accept tests go through real generation via a fake ACP peer.

## 6. CSS injection via segment colours (low)

- Symptom: `color`/`background` are interpolated into `style={…}` after only
  a type check; a `;`-injected value via document POST can add properties.
- Fix: `isSafeCssColor` in `src/lib/segments.ts` (hex, `rgb()`/`rgba()`/
  `hsl()`/`hsla()`, CSS named colours only). Enforce in `parseSpanStyle`,
  `serializeSegments`, `isValidPostDocument`, stored-document sanitize and
  the render guard.
- Gate: unit tests for valid/invalid colours in parser, serializer and
  validation.

## 7. Unbounded ACP output buffers (low)

- Symptom: `acp-discovery` accumulates stdout without a cap and
  `AcpProposalWriter` accumulates `promptText` without a cap.
- Fix: 1 MiB caps; discovery finishes `unverified` on overflow, the writer
  fails the request on overflow.
- Gate: fake-peer tests that flood stdout / emit an oversized response.

## Verification

`vp install` → `vp check` → `vp test` → `vp build` → e2e accept/generation
specs against the fake ACP peer. `CHANGELOG.md` `[Unreleased]` records the
security and behaviour changes.

## Verification evidence

- `vp install` from a clean `node_modules`: exit 0 (assertcheck build explicitly denied).
- `vp check`: pass, no warnings/lint/type errors (88 files).
- `vp test`: 158/158.
- `vp build`: pass.
- `vp run test:e2e`: 35/35 (incl. rewritten accept/ai-proposal/passage specs against the fake ACP peer).
