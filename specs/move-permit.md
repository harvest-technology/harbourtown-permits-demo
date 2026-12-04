# Move a permit to another vehicle

The team's agreed rules for moving a resident's parking permit to another vehicle.
See [the spec guide](README.md) for the API and the fictional test data.

## Intent

As a resident, I want to move my parking permit to my new car, so that I can
keep parking at home with the car I actually drive, without paying again or
losing the months I already paid for.

## Constraints

- **Who may request the move?** Only the permit holder. On the move date the
  municipal register must still list them at the permit's address.
- **Which new vehicles are allowed, and how is that checked?** Only a vehicle
  that the vehicle register lists the holder as keeper of (`keeps(holder, plate)`).
- **When does the new plate become valid, and when does the old one stop?** On
  the move date: from that day the new plate may park and the old plate may not.
  There is no overlap and no gap. Days before the move stay unchanged: the old
  plate still parked then.
- **What happens to the permit's end date and price?** Both stay the same. A
  move is free: no new charge, no refund. A move is not a new permit, so it does
  not count against the limit of 2 permits per address.
- **Which permit states allow a move?** Only a permit that is paid and valid on
  the move date. Unpaid permits, expired permits and permits that have not
  started yet (such as a paid renewal) are refused.

### Open questions

- What if the new plate already has its own valid permit? Not decided yet. Until
  the team decides, refuse the move and flag it. Do not choose a rule.
- Refusal texts are not fixed. The acceptance examples check only whether the
  move succeeds (`ok`), never the `reason`.

## Acceptance criteria

Fixture: R-1001 and R-1002 live at Kadeweg 4. R-1001 keeps HT-101-A and
HT-102-B, and R-1002 keeps HT-201-C. Unless stated otherwise, R-1001 requested a
permit for HT-101-A on 2026-11-02 and paid it. It costs 6000 cents and ends
2027-11-02.

| ID  | Given                                                                  | When                                                                       | Then                                                                                                                                                         |
| --- | ---------------------------------------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| AC1 | R-1001 has a paid permit for HT-101-A                                  | R-1001 moves it to HT-102-B on 2026-11-05                                  | Allowed. On 2026-11-05 HT-102-B may park and HT-101-A may not. On 2026-11-04 HT-101-A still may park. The end date stays 2027-11-02 and the price stays 6000 |
| AC2 | R-1001 has a paid permit for HT-101-A                                  | R-1002 (same address, not the holder) moves it to HT-201-C on 2026-11-05   | Refused. HT-101-A still may park, HT-201-C may not                                                                                                           |
| AC3 | R-1001 has a paid permit for HT-101-A                                  | R-1001 moves it to HT-201-C (not their vehicle) on 2026-11-05              | Refused. HT-101-A still may park, HT-201-C may not                                                                                                           |
| AC4 | R-1001 has an **unpaid** permit for HT-101-A                           | R-1001 moves it to HT-102-B on 2026-11-05                                  | Refused. Neither plate may park                                                                                                                              |
| AC5 | R-1001 has a paid permit for HT-101-A                                  | R-1001 moves it to HT-102-B on 2027-11-02, the day it has expired          | Refused. HT-102-B may not park                                                                                                                               |
| AC6 | Paid permits for R-1001 (HT-101-A) and R-1002 (HT-201-C) at Kadeweg 4  | R-1001 moves theirs to HT-102-B on 2026-11-05                              | Allowed, although the address already has 2 permits. HT-102-B and HT-201-C may park, HT-101-A may not                                                        |

The examples are in [test/acceptance/move.test.ts](../test/acceptance/move.test.ts).

## Out of scope

This change must not alter how requesting a permit, renewing it, paying for it,
prices (`FIRST_PERMIT`, `SECOND_PERMIT`), the 2-per-address limit or the
registers in `permits/src/registers.ts` behave. `test/acceptance/request.test.ts`
must keep passing unchanged. Do not refactor or tidy up code that moving a permit
does not need.

## Instruction

- Work from this spec and from `test/acceptance/move.test.ts`, on the team's
  working branch.
- Before you change code, list your assumptions about anything this spec leaves
  open.
- If an assumption concerns money (price, fees, refunds) or personal data, or
  touches an open question above, stop and ask before building.
- Never edit `test/acceptance/`. If an example looks wrong, say so instead.
- Run `npm run check` before you say you are done.
