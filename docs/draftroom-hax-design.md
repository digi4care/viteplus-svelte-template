# Draftroom: hax ipv ACP

> **Superseded 2026-12-28:** This document's single-peer decision (hax) is replaced by the generic ACP-client design in [`acp-clients-design.md`](./acp-clients-design.md). The decision tables below are retained as historical record, not current backend requirements.

## Summary

De AI-backend van Draftroom wordt **hax** in plaats van ACP via silicon-omni. Draftroom spawnt hax als subprocess in one-shot mode (`hax --raw --no-session --provider=<preset> --model=<preset> -p <prompt>`, of `--json` voor JSON-line output afgesloten door een `result`-record) en parseert het eindantwoord als inert tekstvoorstel. Providers en modellen worden gekozen via **presets**, met een lokale default (llama.cpp). Dit vervangt Q3 uit de vorige grill (silicon-omni als ACP-peer) en past bij de tool-free beslissing uit Q6 daarvan. De spike uit Q12 van die grill wordt bijgewerkt: hij bewijst nu `hax -p --raw` in plaats van `omni acp`.

## Terms

- **hax one-shot** — `hax -p` (of `--json`) draait één prompt af en print het eindantwoord op stdout; exit 0 = ok, 1 = fout, 130 = onderbroken. Avoid: _ACP_, _agent-sessie_.
- **--raw** — hax-mode met alleen de prompt: geen system/context-secties en geen tools. De tool-free variant voor voorstellen. Avoid: _--bare_.

## Why

In de woorden van de gebruiker: eerst hax onderzoeken, ipv ACP. De ACP-route via silicon-omni vroeg om JSON-RPC-sessies, transports en een daemon om alleen een tekstvoorstel te krijgen. hax levert dat met één subprocess-call en schone stdout, en is bovendien de agent waarmee de gebruiker zelf werkt. De vorige grill had ACP gekozen om de harness-keuze open te houden; hax houdt die openheid via providers en presets, zonder protocol-laag.

## Locked decisions

### Q1 — hax als AI-backend in plaats van ACP via silicon-omni?

**Decision: A — hax als enige AI-backend (subprocess, `-p` of `--json`).**

| Option                                       | ux       | correct  | risk      | cost     |
| -------------------------------------------- | -------- | -------- | --------- | -------- |
| **A — hax als enige AI-backend**             | **good** | **good** | **mixed** | **good** |
| B — ACP via silicon-omni behouden            | mixed    | good     | good      | mixed    |
| C — Beide: hax als default, ACP als fallback | mixed    | mixed    | mixed     | poor     |

Rejected: B behoudt een protocol-laag die de proposal-loop niet nodig heeft; C betaalt dubbele implementatie en testlast voor een fallback die niemand heeft gevraagd.

### Q2 — Welke hax-mode voor voorstellen?

**Decision: A — `--raw --no-session` (prompt-only, geen tools, disposable).**

| Option                                     | ux       | correct  | risk     | cost     |
| ------------------------------------------ | -------- | -------- | -------- | -------- |
| **A — `--raw --no-session`**               | **good** | **good** | **good** | **good** |
| B — `--bare` (tools beschikbaar)           | mixed    | poor     | poor     | mixed    |
| C — Sessies met `--resume=ID` hergebruiken | mixed    | mixed    | mixed    | mixed    |

Rejected: B laat tools beschikbaar, waardoor een voorstel kan muteren in plaats van inert te blijven; C hoopt sessiegeschiedenis op van weggegooiide voorstellen. Opvolgvragen sturen de passage opnieuw mee, wat past bij het single-scope-model van de mock.

### Q3 — Provider- en modelstrategie?

**Decision: C — Configurabel via presets (`--provider`, `--model`, `--effort`), default lokaal (llama.cpp).**

| Option                                  | ux       | correct  | risk      | cost      |
| --------------------------------------- | -------- | -------- | --------- | --------- |
| A — Lokaal eerst: llama.cpp als default | good     | mixed    | mixed     | good      |
| B — Cloud-provider als default          | good     | good     | mixed     | poor      |
| **C — Presets, default lokaal**         | **good** | **good** | **mixed** | **mixed** |

Rejected: A alleen is te rigide als er een reden is om cloud te gebruiken; B maakt cloud de norm en betaalt kosten en netwerkafhankelijkheid. Presets worden de opvolger van de Settings clients/routes uit de mock en worden eerlijk gelabeld (lokaal vs cloud).

## Routine choices

Geen routinekeuzes in deze grill; alle drie de vragen waren durable.

## Verified facts

- hax is een minimalist, terminal-native coding agent in C, single binary, v0.8.0 (2026-12-21), 1125 stars, MIT, Linux/macOS/FreeBSD/OpenBSD (Windows via WSL); prebuilt static binaries voor Linux x86_64/aarch64 en macOS Apple Silicon.
- One-shot mode: `hax -p "prompt"` print het eindantwoord op stdout; `--json` (impliceert `-p`) levert JSON-line records afgesloten door een `result`-record; gepipe'de stdin wordt context; bij programmatisch starten stdin redirecten vanaf `/dev/null`. Exit-codes: 0 ok, 1 fout (waaronder provider-fout of `max_turns`), 130 onderbroken door SIGINT/SIGTERM.
- Flags: `--raw` (alleen prompt, geen system/context, geen tools), `--bare` (tools en omgeving, geen project/delegatie-context), `--no-session` (disposable), `--provider`, `--model`, `--effort`, `--preset` (expliciete flags winnen).
- Providers: OpenAI (+compatible), Anthropic (+compatible), Codex, OpenRouter, OpenCode Zen/Go, DeepSeek, llama.cpp, Ollama en custom endpoints. Lokale modellen zijn first-class: `llama-server -m [model].gguf` starten en `hax --provider llama.cpp` auto-discovered het model.
- hax heeft geen per-command approval prompts en is geen security boundary; daarom is `--raw` (geen tools) de juiste mode voor inert voorstellen.
- De vorige grill (`docs/draftroom-next-step-design.md`) besliste: native gpuix-svelte, SQLite duurzaam, core-set van 7 block-types, layers 0–5, spike eerst. Q3 daarvan (silicon-omni) wordt door deze grill vervangen; Q6 daarvan (tool-free nu, upgrade later) blijft gelden en wordt hier door `--raw` afgedwongen.

## Risks

- **hax is een coding agent, geen teksteditor.** `--raw` verwijdert tools en context, maar de spike moet bewijzen dat de output stabiel en parseerbaar is (vooral `--json` en de `result`-record) en dat de prompt de passage en instructie volledig overdraagt.
- **Provider-afhankelijkheid verschuift, verdwijnt niet.** Presets verbergen de provider niet; een lokale default vereist een draaiende `llama-server` met een voldoende model, en cloud-presets kosten geld en netwerk. De UI moet lokaal vs cloud eerlijk labelen.
- **Geen sessie-continuïteit.** `--no-session` maakt elke vraag vers; opvolgvragen moeten passage en geschiedenis opnieuw meesturen. Dat past bij het single-scope-model, maar is een bewuste beperking.
- **Omni/silicon-omni is verworpen als peer.** Als een toekomstige feature volledige agent-sessies met tools nodig heeft, is ACP dan alsnog een mogelijke route — maar dat is een nieuwe beslissing, geen terugvaloptie.

## Deferred

- **ACP als terugval of latere upgrade** — alleen heropenen als een feature volledige agent-sessies (tools, filesystem, terminals) nodig maakt; tot dan geldt tool-free via `--raw`.
- **Preset-catalogus en defaults** (welke lokale modellen, welke cloud-providers, welke effort-waarden) — heropenen in Layer 4 (Settings), zodra de preset-UI bestaat.
- **De spike-kill-criteria bijwerken** — `omni acp` vervangen door `hax --raw --no-session -p` met `--json`-parsing; heropenen zodra de spike start.

## Open threads

Geen onbesliste discussiepunten. Alle drie de vragen zijn beantwoord en de boom is volledig doorlopen.
