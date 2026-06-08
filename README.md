# Opportunity Pipeline — Setup

Install dependencies and browsers, then run the TypeScript script.

Install dependencies:

```bash
npm install
```

This will automatically run the Playwright browser installer via the `postinstall` script. If you prefer to run it manually:

```bash
npx playwright install
```

To run the script directly with `ts-node`:

```bash
npm start
```

Or use the helper script:

```bash
./install.sh
```
