This is a [Next.js](https://nextjs.org) project bootstrapped with
[`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3002](http://localhost:3002) with your browser to see the
result.

You can start editing the page by modifying `app/page.tsx`. The page
auto-updates as you edit the file.

This project uses
[`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts)
to automatically optimize and load [Geist](https://vercel.com/font), a new font
family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js
  features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out
[the Next.js GitHub repository](https://github.com/vercel/next.js) - your
feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the
[Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme)
from the creators of Next.js.

Check out our
[Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying)
for more details.

## Env Sync & Deploy Script

`scripts/sync-env-and-deploy.sh` pushes environment variables to Vercel for a
given git branch (passed as a required argument), then runs `git push` so
Vercel's Git integration handles the deploy.

### Branch → target mapping

| Git branch | Vercel target | Branch scoping            |
| ---------- | ------------- | ------------------------- |
| `dev`      | `preview`     | `--git-branch=dev`        |
| `main`     | `production`  | (none - applies globally) |

Any other branch is rejected to prevent accidental writes to the wrong target.

### Env file layout

Create up to four files in the project root. All are gitignored via the `.env*`
rule in `.gitignore`.

| File                     | Target     | Sensitive? | Pushed with `--sensitive` |
| ------------------------ | ---------- | ---------- | ------------------------- |
| `.env.preview`           | preview    | No         | No                        |
| `.env.preview.secret`    | preview    | Yes        | Yes                       |
| `.env.production`        | production | No         | No                        |
| `.env.production.secret` | production | Yes        | Yes                       |

**File format** - standard dotenv:

```bash
# Comments and blank lines are ignored
NEXT_PUBLIC_SITE_URL=https://staging.payshield.app
FEATURE_FOO=true
DATABASE_URL="postgres://user:pass@host/db"   # surrounding quotes are stripped
```

Sensitive values (API keys, tokens, DB URLs) **must** go in the `.secret` file
so they get the `--sensitive` flag, which encrypts them at rest and hides them
from Vercel logs and the dashboard UI.

Never put secrets in `NEXT_PUBLIC_*` variables - those are bundled into the
client and exposed to the browser.

### Usage

The branch name is a **required positional argument** - must be `dev` or `main`.

```bash
# Sync preview env vars and push the dev branch
./scripts/sync-env-and-deploy.sh dev

# Sync production env vars and push the main branch
./scripts/sync-env-and-deploy.sh main

# Sync env vars only - do not push the branch
./scripts/sync-env-and-deploy.sh dev --no-push

# Print every command without executing
./scripts/sync-env-and-deploy.sh main --dry-run
```

### What the script does, step by step

1. **Reads the branch name** from the first positional argument.
2. **Maps the branch** to a Vercel target (`dev` → preview, `main` →
   production). Any other value aborts the script.
3. **Backs up the current Vercel env** for that target into `.env.vercel.old`
   via `vercel env pull` (preview pulls are scoped with `--git-branch=dev`). Use
   this file to recover values if a sync goes wrong. **Note:** sensitive values
   that were added with `--sensitive` come back as decrypted values in the
   pulled file - treat `.env.vercel.old` as sensitive and never commit it (it is
   covered by the `.env*` gitignore rule).
4. **Reads the non-sensitive file** for the target and, for each `KEY=value`
   line:
   - Runs `vercel env rm <KEY> <target> [--git-branch=dev] --yes` first so the
     script is idempotent (`vercel env add` errors if the key already exists).
   - Runs `vercel env add <KEY> <target> [--git-branch=dev]` with the value
     piped via stdin.
5. **Reads the sensitive file** for the target and repeats step 4, but adds
   `--sensitive` so the value is encrypted and hidden from logs.
6. **Pushes the branch** with `git push origin <branch>`. Vercel's Git
   integration sees the push and triggers the matching deploy (preview for
   `dev`, production for `main`). Skipped if `--no-push` is passed.

### Prerequisites

- The project must be linked to Vercel - `.vercel/project.json` should exist. If
  it does not, run `vercel link` once.
- You must be logged in to the Vercel CLI. Verify with `vercel whoami`.
- Git remote `origin` must point at the repo connected to the Vercel project,
  with Vercel's Git integration enabled - that is what triggers the deploy on
  push.

### Gotchas

- **`vercel env rm` then `add` is not atomic.** If the script is interrupted
  between the two calls, the var will be missing on Vercel until the script is
  re-run. Re-running is safe.
- **`vercel env pull` is not part of this script.** If you want to mirror the
  Vercel state back into `.env.local`, run `vercel env pull .env.local --yes`
  separately. Note that it overwrites the file entirely.
- **The `.env*` rule in `.gitignore` covers these files**, but double-check
  before committing if you ever add a new dotenv file with a different name.
- **Branch-scoped preview vars only apply to the named branch.** Vars in
  `.env.preview` are scoped to `--git-branch=dev`, so other preview branches
  will not see them.
