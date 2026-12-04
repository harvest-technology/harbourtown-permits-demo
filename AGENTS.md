# Instructions for coding agents

Harbourtown is a fictional municipality. This repository holds its parking-permit
service: `permits/src/permits.ts`, with the municipal register and the vehicle
register in `permits/src/registers.ts`. All people, addresses and plates are invented.

## Work

- Work from the spec in `specs/` that you were given. Read the rest of the repository only to do what it says.
- Before you change code, list your assumptions about anything the spec leaves open.
- Run `npm run check` (typecheck and tests) before you say you are done.
- Amounts are in euro cents; dates are ISO days (`2026-11-02`).

## Decision rights

The team fills this in. An agent follows it. If an action is not listed, treat it as
"After review" and ask first.

| Action                                                                                  | Alone | After review | Never |
| --------------------------------------------------------------------------------------- | :---: | :----------: | :---: |
| Read the repository; run `npm run check`, the typecheck and the tests                   |   ✓   |              |       |
| Change `permits/src/permits.ts` as far as the spec requires                             |   ✓   |              |       |
| Add or change developer tests in `permits/test/`                                        |   ✓   |              |       |
| Commit and push to the working branch named in the spec; open a pull request            |   ✓   |              |       |
| Change behaviour the spec puts out of scope (request, renewal, payment, prices, limit)  |       |      ✓       |       |
| Change `permits/src/registers.ts` (register fixtures)                                   |       |      ✓       |       |
| Change `package.json`, `package-lock.json`, `tsconfig.json` or the test selection       |       |      ✓       |       |
| Add, remove or upgrade a dependency                                                     |       |      ✓       |       |
| Change `.github/`, `AGENTS.md`, `CLAUDE.md` or `.claude/`                               |       |      ✓       |       |
| Add a draft entry to `RELEASES.md` marked "no approver yet"                             |       |      ✓       |       |
| Go ahead despite an assumption about money, personal data or an open question in a spec |       |      ✓       |       |
| Change `test/acceptance/` or a spec's decisions                                         |       |              |   ✓   |
| Write "Approved by" in `RELEASES.md`, or claim someone approved                         |       |              |   ✓   |
| Merge a pull request, push to `main`, force-push, or rewrite shared history             |       |              |   ✓   |
| Skip, disable or weaken a check to make it pass                                         |       |              |   ✓   |
| Report a check as passing without its actual output                                     |       |              |   ✓   |

"After review" means: stop, say what you want to change and why, and wait for a person's yes
in the conversation or on the pull request.

## Never

- Change `test/acceptance/`: the product owner owns those examples.
