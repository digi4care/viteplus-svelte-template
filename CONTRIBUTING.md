# Contributing

Thanks for helping improve this public starter template.

## Report an issue

Use the repository's **Bug report** or **Feature request** issue form. Check existing issues first. Do not post vulnerability details in public issues or pull requests; follow [SECURITY.md](SECURITY.md) instead.

## Development

Use the Vite+ toolchain. Install dependencies with `vp install`; start the app with `vp dev`. Before submitting a pull request, run the checks in the CI order:

```sh
vp check --fix
vp test
vp build
```

Keep application code TypeScript-only. Use `lang="ts"` for Svelte script blocks, and keep tests in the repository's `*.test.svelte.ts` format using `vite-plus/test`.

## Pull requests

Keep changes focused. Describe the problem and the change, reference a related issue when relevant, and report the checks you ran using the pull request template.
