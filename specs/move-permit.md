# Move a permit to another vehicle

This is your team's draft, not an agreed policy. Replace every bracketed prompt
with a decision or an explicit question before asking the agent to build it.
See [the spec guide](README.md) for the API, fictional test data and a copyable test.

## Intent

As a resident, I want to move my parking permit to my new car, so that
it can keep using one parking permit without buying a new permit.

## Constraints

- Who may request the move? Only the registered resident who owns the permit.
- Which new vehicles are allowed, and how is that checked? The new plate must
  be registered to the same resident and address.
- When does the new plate become valid, and when does the old one stop? The new
  plate becomes valid on the move date; the old plate stops parking on that date.
- What happens to the permit's end date and price? Keep the permit end date and
  price unchanged.
- Which permit states allow a move, such as paid, unpaid or expired? Allow moves
  for paid permits only; refuse unpaid and expired permits.

## Acceptance criteria

Write concrete cases. Start with one, give it an ID and use that same ID in
your test name. Add more rows for other decisions your team makes.

| ID  | Given                                                       | When                                        | Then                                                       |
| --- | ----------------------------------------------------------- | ------------------------------------------- | ---------------------------------------------------------- |
| AC1 | R-1001, a paid permit for HT-101-A, and HT-102-B registered to R-1001 | R-1001 requests the move on 2026-11-05 | Move is allowed; HT-101-A may not park and HT-102-B may park on 2026-11-05 |

## Out of scope

Existing permits, payments, renewals, cancellation rules, and requests for other
residents must remain unchanged.

## Instruction

List assumptions before coding, stop and ask before decisions involving money or
personal data, and implement only the move rules specified here.
