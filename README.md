# Dev Tools

Client-side developer toolbox built with Angular 22 and Vitest for JSON, Text, SQL, Auth/Crypto, APIs, DevOps configs, and .NET/Spring/Angular code generation. Everything runs 100% locally in the browser with zero server calls.

## Development server

Start the local dev server at `http://localhost:4200/` (uses root `/` base href):

```bash
npm start
```

## Building

Build the production bundle (output goes to `dist/dev-tools`):

```bash
npm run build
```

## Deploying to GitHub Pages

Deploys to `https://surajsinghpawar.github.io/dev-tools/` with `--base-href=/dev-tools/`:

```bash
npm run deploy
```

## Running unit tests

Execute unit tests with Vitest:

```bash
npx ng test --watch=false
```
