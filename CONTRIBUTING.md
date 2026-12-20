# Contributing to DeepSeek Plugins

Thanks for helping make these plugins better. Bug reports, documentation fixes, translations, tests and focused code changes are all welcome.

By participating, you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Ways to help

- **Report a bug** — use the **Bug report** issue form. Include the plugin and version, DeepSeek Harness version, OS, steps to reproduce, expected result and what actually happened. Remove tokens, personal data and private conversation content from logs.
- **Request a feature** — use the **Feature request** form. Describe the problem first, then the proposed solution and alternatives.
- **Fix docs, translations or tests** — no issue needed; open a PR.
- **Send code** — keep it to one focused change per pull request.

**Before building a new plugin or feature**, spend a few minutes searching npm (`dsh <keyword>`), GitHub (`topic:dsh-plugin`, English and Chinese keywords) and the community indexes. If an existing plugin already covers the idea, contribute there or link it in an issue — don’t duplicate without a clear reason.

Security problems: do **not** open a public issue. Follow [SECURITY.md](SECURITY.md).

## Development setup

You need Node.js 22 or newer (tested with Node 24) and Git. Nothing needs to be installed globally.

```sh
git clone https://github.com/ionutcnu/deepseek-plugins.git
cd deepseek-plugins
npm install --prefix plugins/dsh-chat-delete   # host tests import DSH runtime packages
npm test
```

`npm test` runs [scripts/test-all.mjs](scripts/test-all.mjs), which checks syntax and runs every `test/*.test.mjs` suite. You can also run one suite:

```sh
cd plugins/dsh-inline-dictation && npm test
cd plugins/dsh-completion-alerts && npm test
cd plugins/dsh-chat-delete && npm test
```

### Trying a plugin in DSH

From the repository root:

```sh
dsh plugin --profile desktop add ./plugins/<plugin-folder>
```

Use your own profile name if it is not `desktop` (Web profiles are often `web`). The profile links the folder, so edits are picked up when the plugin is reloaded: disable and re-enable it on the Plugins page, or reload the window. Removing the bundle works the same way as any other DSH plugin.

When you switch from an older copy, remove the old bundle first — the names are listed in the root [README](README.md#replacing-the-earlier-local-copies).

## Repository conventions

- One DSH bundle per folder: `plugins/<npm-package-name>/`.
- `package.json` must keep `dsh.bundle.patch`; a client plugin also declares `dsh.client` and exports `./client`.
- Keep `private` absent and `license` set to `MIT` for publishable packages. Set `engines.dsh` to the DSH versions you actually tested.
- Put the user-facing package title and description in `locale/en.json` (`meta.title`, `meta.description`). Add a `CHANGELOG.md` entry when behaviour changes.
- Each plugin has a `README.md` covering what it does, installation, requirements, use and limits.
- Forks must keep the original licence and attribution (see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)).
- Do not commit `node_modules`, `.npm-cache`, credentials, recordings, model caches or private session data.

### Tests

- Every plugin’s `npm test` must pass before a PR is ready.
- Add or update a test for changed behaviour. Pure helpers can be exported through `__test` and covered with `node:test`.
- `scripts/test-all.mjs` runs `node --check` on plugin sources and then runs each test file with inherited stdio.

## Adding a new plugin

1. Copy the smallest suitable plugin folder to `plugins/<new-package-name>/`.
2. Update `package.json`: name, version, description, keywords, repository directory, homepage and `engines.dsh`; update `cordis.patch.yml` and the client module id to the new package name.
3. Update `locale/en.json`, `README.md` and `CHANGELOG.md`.
4. Add the folder to the root README table and to `scripts/test-all.mjs`.
5. Run `npm test` and try it in a DSH profile.

## Pull requests

1. Fork the repository and create a branch from `main` (for example `fix/chat-delete-…`).
2. Make one focused change; include tests and docs.
3. Run `npm test` and mention anything you could not verify (real microphone, OS notification, etc.).
4. Open the PR using the template. Link any related issue.

Maintainers may ask for changes, or close a PR when the direction does not fit the collection. Keep discussion in the issue/PR thread.

## Releasing (maintainers)

1. Bump the plugin’s `package.json` version and add a `CHANGELOG.md` entry.
2. From that plugin folder run `npm publish --access public` (after `npm login`).
3. Tag the release, for example `dsh-inline-dictation@0.1.0`.
4. Update the root README table if the package or version changed.
