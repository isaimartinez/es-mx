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
npm publish
```

`prepublishOnly` runs the types, the linter, the tests, the gate for English and the check of the package first, and stops if one fails.

## After

npm needs a few minutes. The first time it served `0.0.0-stage` for a bit more than a minute, an empty package that installs without an error. Wait until this answers with the new version:

```bash
npm view @isaimartinez/es-mx version
```

Then, in an empty folder, `npm install @isaimartinez/es-mx` and the snippets of the README.

The tag goes on the commit that was published, with its version, so nothing is merged into `main` between the two. For 0.2.0:

```bash
git tag v0.2.0
```

```bash
git push origin v0.2.0
```

The release on GitHub uses that tag. Its notes are short: what changed, and what is still not detected.

```bash
gh release create v0.2.0 --verify-tag --title v0.2.0 --notes-file notes.md
```

For the next versions, change `version` in `package.json` with `npm version`, in a pull request. The README goes in the package, so it has to describe the new version before publishing.

The [playground](../playground/README.md#publish-it) does not wait for npm. CI publishes it with each merge to `main`.
