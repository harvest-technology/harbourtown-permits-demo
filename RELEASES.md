# Releases

Newest first. Every line names a change in this release and who approved it.

## Unreleased (draft)

Drafted by Claude Code. Not approved yet: the team sets the version number and the approver of each line.

- Residents can move their paid, valid permit to another vehicle they keep, from the day they ask. The old vehicle may park until the day before. The permit keeps its end date and price; the move is free and does not count against the limit of 2 permits per address. Only the holder can move it, and only while still registered at the address. A move to a vehicle that already has a valid permit is refused until the team decides (open question in `specs/move-permit.md`). Approved by: none yet.
- When a permit moves, its renewals for the old vehicle move with it, paid or unpaid. This rule is not in the spec yet: the build commit says it was agreed with the product owner in conversation. Approved by: none yet.
- Coding agents now have decision rights in `AGENTS.md`, code owners in `.github/CODEOWNERS` and Claude Code permission rules in `.claude/settings.json`. The code owners are placeholders and only take effect once branch protection on `main` requires their review. Approved by: none yet.

## 2.4

- Residents request a permit online; a renewal starts when the current permit ends. Approved by the product owner.
