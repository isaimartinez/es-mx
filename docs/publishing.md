# Publishing

Nothing here runs by itself. CI has no token for npm, and only the owner publishes.

**The first version is 0.1.0.** One small model has been measured and the API can still change, and that is what a 0.x version says.

## Before the first time

- An npm account with two-factor authentication.
- The package is `@isaimartinez/es-mx`, under the npm account of the owner. npm refused `es-mx`: [decision 1](decisions.md#1-name).

## Steps

From an updated `main`, with CI green, on the Node of `.tool-versions`:

```bash
git switch main
```

```bash
git pull
```

```bash
npm ci
```

```bash
npm login
```

Look at what would be uploaded, without uploading it. It should be `dist/`, `package.json`, `README.md` and `LICENSE`:

```bash
npm publish --dry-run
```

**This one is public, and a version number can never be used twice:**

```bash
npm publish --access public
```

`prepublishOnly` runs the types, the linter, the tests, the gate for English and the check of the package first, and stops if one fails.

## After

```bash
npm view @isaimartinez/es-mx version
```

```bash
git tag v0.1.0
```

```bash
git push origin v0.1.0
```

Then, in an empty folder, `npm install @isaimartinez/es-mx` and the first snippet of the README.

For the next versions, change `version` in `package.json` with `npm version`, in a pull request.
