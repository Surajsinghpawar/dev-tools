# Repository Instructions for Agents

- Before working on any tool under `src/app/`, read its entry in [TOOLS.md](./TOOLS.md) first to jump straight to the exact component, util, worker, spec, storage keys, and known quirks instead of searching the entire repository.
- Whenever you add, remove, or change a tool's features, options, modes, routes, files, storage keys, keyboard shortcuts, or fix a bug listed in `TOOLS.md`, update the tool's entry in [TOOLS.md](./TOOLS.md) as part of the same task.
- Keep all tool behavior 100% client-side with zero new backend calls.
- Respect `angular.json` budgets (`600kB` initial warn — currently ~`581.84 kB`; `40kB` `anyComponentStyle` warn) and use `--dt-*` design tokens in SCSS.
- Remember the exact signature of `shared/download.ts`: `downloadTextFile(filename, content, mimeType)`.
