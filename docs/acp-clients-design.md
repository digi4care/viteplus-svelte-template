# Draftroom ACP clients design

**Status: current design, decided 2026-12-28.** This document is the canonical backend model for Draftroom and supersedes the single-peer decisions in the historical decision records; their tables remain unchanged. For the chronological decision/work record and validation snapshot, see [`traceability-2026-12-28.md`](./traceability-2026-12-28.md).

## Protocol and configuration

ACP is the universal agent protocol: JSON-RPC over stdio. Draftroom starts an ACP peer as a subprocess; no peer, executable, preset system, or vendor is the product's required backend. The currently implemented peer is `omp` as an example of a configured client, not the backend choice.

- **Client**: an ACP peer identity and active gate with `name`, `note`, and `active`. Any compatible ACP peer can be added; client configuration has no invocation fields or peer-specific assumptions.
- **Route**: a named configuration attached to a `clientId`, with `name`, `command`, `args`, `model`, `capability`, `active`, `isDefault`, and `env`. The route is the sole source of invocation command, arguments, and environment. `capability` identifies the selected capability when the peer exposes such choices.
- **Effective AI settings**: global defaults cascade to an article; a per-article override replaces the inherited route, model, thinking, and mode values. The effective selection is a route/model/thinking/mode tuple resolved for the current article. Article tone/guidelines are a distinct surface and are not implicitly part of this cascade.

**Decided 2026-12-29 (Iteration 4):** the route is the sole invocation source: its `command`, `args`, and `env` are used as-is to start the peer. The client supplies identity and the active gate only (`name`, `note`, `active`); an inactive client makes its routes ineligible for verification. There is no client/route merge or override behavior. `AcpProposalWriter` continues using its current default `omp` invocation; settings routes are not wired into proposal execution by this decision.

## Capabilities and verification

Model and thinking choices must come from the selected client's capabilities after that configuration has been verified. Do not treat static fixture/sample options as live capabilities, nor expose model/thinking choices as verified before verification succeeds.

**Decided 2026-12-29 (Iteration 4):** route verification starts the route's command/args with its environment, performs ACP JSON-RPC `initialize`, then `session/new` to read advertised models where supported, under a six-second timeout. No fixture or sample capability is presented as live. Peers that fail to start, reject discovery, close early, or time out receive an explicit `unverified` result; model and thinking remain free-text and visibly unverified when no advertised choices are available. Verified results are cached only against the route/client signature and are invalidated by route or client edits. Thinking options are used only when the peer advertises them. The product-graph decisions `OQ-06`, `OQ-07`, `OQ-19`, and `D-06` are resolved by this record: live discovery is selected, free-text fallback is explicit, and edits invalidate stale verification.

## Proposal scope

For now, Draftroom uses ACP only to produce tool-free text proposals. It does not grant filesystem, terminal, or other tool access as part of this design. Proposals remain inert until the author explicitly accepts them; the ACP client does not directly mutate article content. A broader agent session/tool permission model is outside this iteration.

## Persistence

**Decided 2026-12-28:** persist client definitions, route definitions, global AI settings, and per-article overrides durably in local SQLite. The real data model is planned for iteration 3; this is not a mock/session-only persistence requirement. Keep the product local-first; this decision does not imply cloud sync or multi-user storage. The product graph's original persistence question (`OQ-28`, `D-01`, `REQ-057` and `REQ-056`) is resolved for the settings/data durability boundary by this decision.

Iteration 3 added `ai_clients`, `ai_routes`, `global_ai_settings`, and `post_ai_settings` using SQLite `PRAGMA user_version` migration 0 → 1. Iteration 4 migrates v1 → v2 by dropping the client invocation columns and adding the identity note; existing `posts`, schema-v3 `post_documents`, route/global/article settings, and all stored rows remain intact. Fresh databases are created at v2. Routes reference clients with cascade-on-delete; selected routes in globals/article settings use set-null on delete. At most one route may be default. No sample client or route rows are inserted.

## Home overview

**Decided 2026-12-29 (Iteration 4):** `S-HOME` uses only persisted, measurable data: draft/article count, word totals computed from saved schema-v3 document blocks, most recent `updated_at`, and recent articles ordered by `updated_at` descending. The current schema has no persisted article status, so it does not invent a Ready count; all current posts are drafts. No notes, proposal-acceptance, or writing-rhythm metrics are shown. This resolves the Home metric/order scope in `D-11` for the real-data implementation.

## Source references

The mock is a visual source, not a normative backend or persistence specification:

- Settings clients and client form: `docs/ai-content-writer-full-prototype.html:1791-1909` (including client fields and active state).
- Settings routes and verification: `docs/ai-content-writer-full-prototype.html:1910-1968`.
- Article tone/guidelines: `docs/ai-content-writer-full-prototype.html:1618-1662` (`S-INSP-TONE`).
- Article AI settings and override: `docs/ai-content-writer-full-prototype.html:1663-1717` (`S-INSP-AI`).
- Product graph surfaces: `S-SET-CLIENTS`, `S-SET-ROUTES`, `S-SET-GLOBALS`, `S-INSP-AI`, `S-INSP-TONE` (product graph §3.10–3.11; surface inventory near lines 72–75).
- Relevant graph requirements: `REQ-035`–`REQ-036` (observed client/routes mechanics), `REQ-049`–`REQ-054` (candidate consistency requirements), `REQ-057` (`OQ-28`/`D-01` persistence question), `REQ-066`–`REQ-071` (AI settings and client/route verification open decisions), and `REQ-084` (`D-12` product boundary).
- Relevant open questions/decision points: `OQ-01`–`OQ-10`, `OQ-19`, `OQ-28`; `D-01`, `D-02`, `D-05`, `D-06`, `D-12`. `OQ-06`, `OQ-07`, `OQ-19`, and `D-06` are decided by this 2026-12-29 record as described above; retain their product-graph identifiers for traceability. The graph's observed mock behavior and unresolved intent remain distinguishable; this design decides generic ACP clients, route-only invocation, live verification with an unverified fallback, tool-free proposals, and durable SQLite persistence.

The two historical single-peer decision records each carry a superseded 2026-12-28 banner. Their decision tables are historical only.
