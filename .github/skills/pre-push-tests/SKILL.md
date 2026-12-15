---
name: pre-push-tests
description: Maintain frontend pre-push checks for tests, builds, and sensitive data in outgoing commits.
---

# JobAgent frontend pre-push checks

Use this skill when configuring, troubleshooting, or preparing a push from the frontend repository.

The skill documents the procedure; it does not execute automatically. The executable `.githooks/pre-push` hook invokes the scanner and test commands to enforce the checks.

## What runs before a push

The frontend repository has a tracked hook at `.githooks/pre-push`. Before allowing a push, it:

1. Scans outgoing commits for `.env` files, private-key/credential filenames, private-key blocks, and common credentials such as cloud, GitHub/GitLab, npm, Google, OpenAI, Stripe, Slack, database, bearer-token, and API-key assignments.
2. Runs `npm test`.
3. Runs `npm run build`.

The scanner checks the complete outgoing commit history, so adding a secret and deleting it in a later commit still blocks the push. On failure it reports the affected file without printing the sensitive value.

## Enable the hook

Git does not activate a hook merely because its file is committed. Configure each local clone once from the frontend repository root:

```sh
git config core.hooksPath .githooks
git config --get core.hooksPath
```

The second command should print `.githooks`.

## Run checks manually

```sh
npm test
npm run build
```

The sensitive-data scan runs as part of the pre-push hook; do not bypass it with `git push --no-verify`. `.env` and `.env.*` files are ignored by Git by default; `.env.example`, `.env.sample`, and `.env.template` are allowed by filename, but actual secret-like values in them are still detected.

If a credential is detected, remove it from every outgoing commit; deleting it only in a later commit is not sufficient. Revoke or rotate any credential that may already have been exposed, and never paste its value into a commit, issue, or chat.

## Scope and limitations

The local scanner checks common secret formats and filenames, but cannot guarantee detection of every arbitrary or encoded credential. It runs only in clones where `core.hooksPath` is configured and can be bypassed with `--no-verify`. For server-side protection, enable GitHub secret scanning and push protection where available.
