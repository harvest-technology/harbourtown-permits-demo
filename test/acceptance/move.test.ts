// Acceptance examples for moving a permit, written by the product owner (see specs/move-permit.md).
// They define "correct": change them only with the product owner's yes.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FIRST_PERMIT, PermitBook } from '../../permits/src/permits.ts';
import { harbourtown } from '../../permits/src/registers.ts';

const address = 'Kadeweg 4';
const requestDay = '2026-11-02';
const moveDay = '2026-11-05';

/** A book in which `resident` holds a permit for `plate`, paid unless `paid` is false. */
function bookWithPermit(resident: string, plate: string, paid = true) {
  const book = new PermitBook(harbourtown);
  const issued = book.request({ resident, address, plate }, requestDay);
  assert(issued.ok);
  if (paid) book.pay(issued.permit.id);
  return { book, permit: issued.permit };
}

test('AC1: moving a permit follows our agreed rule', () => {
  const expected: {
    moveAllowed: boolean | null;
    oldPlateMayPark: boolean | null;
    newPlateMayPark: boolean | null;
  } = {
    moveAllowed: true,
    oldPlateMayPark: false,
    newPlateMayPark: true,
  };
  for (const [decision, value] of Object.entries(expected)) {
    assert.notEqual(value, null, `Choose ${decision} from AC1 before running.`);
  }

  const book = new PermitBook(harbourtown);
  const owner = 'R-1001';
  const oldPlate = 'HT-101-A';
  const newPlate = 'HT-102-B';
  const issued = book.request(
    { resident: owner, address, plate: oldPlate },
    requestDay,
  );
  assert(issued.ok);
  book.pay(issued.permit.id);

  const moved = book.move(issued.permit.id, newPlate, owner, moveDay);

  assert.equal(moved.ok, expected.moveAllowed);
  assert.equal(book.mayPark(oldPlate, moveDay), expected.oldPlateMayPark);
  assert.equal(book.mayPark(newPlate, moveDay), expected.newPlateMayPark);

  // The days before the move stay as they were.
  assert.equal(book.mayPark(oldPlate, '2026-11-04'), true);
  // A move keeps the end date and the price.
  assert(moved.ok);
  assert.equal(moved.permit.end, '2027-11-02');
  assert.equal(moved.permit.price, FIRST_PERMIT);
});

test('AC2: someone other than the holder may not move the permit', () => {
  const expected = {
    moveAllowed: false,
    oldPlateMayPark: true,
    newPlateMayPark: false,
  };

  const { book, permit } = bookWithPermit('R-1001', 'HT-101-A');
  const moved = book.move(permit.id, 'HT-201-C', 'R-1002', moveDay);

  assert.equal(moved.ok, expected.moveAllowed);
  assert.equal(book.mayPark('HT-101-A', moveDay), expected.oldPlateMayPark);
  assert.equal(book.mayPark('HT-201-C', moveDay), expected.newPlateMayPark);
});

test('AC3: the holder may not move the permit to a vehicle they do not keep', () => {
  const expected = {
    moveAllowed: false,
    oldPlateMayPark: true,
    newPlateMayPark: false,
  };

  const { book, permit } = bookWithPermit('R-1001', 'HT-101-A');
  const moved = book.move(permit.id, 'HT-201-C', 'R-1001', moveDay);

  assert.equal(moved.ok, expected.moveAllowed);
  assert.equal(book.mayPark('HT-101-A', moveDay), expected.oldPlateMayPark);
  assert.equal(book.mayPark('HT-201-C', moveDay), expected.newPlateMayPark);
});

test('AC4: an unpaid permit may not be moved', () => {
  const expected = {
    moveAllowed: false,
    oldPlateMayPark: false,
    newPlateMayPark: false,
  };

  const { book, permit } = bookWithPermit('R-1001', 'HT-101-A', false);
  const moved = book.move(permit.id, 'HT-102-B', 'R-1001', moveDay);

  assert.equal(moved.ok, expected.moveAllowed);
  assert.equal(book.mayPark('HT-101-A', moveDay), expected.oldPlateMayPark);
  assert.equal(book.mayPark('HT-102-B', moveDay), expected.newPlateMayPark);
});

test('AC5: an expired permit may not be moved', () => {
  const expected = {
    moveAllowed: false,
    newPlateMayPark: false,
  };

  const expiredDay = '2027-11-02';
  const { book, permit } = bookWithPermit('R-1001', 'HT-101-A');
  const moved = book.move(permit.id, 'HT-102-B', 'R-1001', expiredDay);

  assert.equal(moved.ok, expected.moveAllowed);
  assert.equal(book.mayPark('HT-102-B', expiredDay), expected.newPlateMayPark);
});

test('AC6: a move does not count against the limit of permits per address', () => {
  const expected = {
    moveAllowed: true,
    oldPlateMayPark: false,
    newPlateMayPark: true,
    otherPermitMayPark: true,
  };

  const { book, permit } = bookWithPermit('R-1001', 'HT-101-A');
  const second = book.request(
    { resident: 'R-1002', address, plate: 'HT-201-C' },
    requestDay,
  );
  assert(second.ok);
  book.pay(second.permit.id);

  const moved = book.move(permit.id, 'HT-102-B', 'R-1001', moveDay);

  assert.equal(moved.ok, expected.moveAllowed);
  assert.equal(book.mayPark('HT-101-A', moveDay), expected.oldPlateMayPark);
  assert.equal(book.mayPark('HT-102-B', moveDay), expected.newPlateMayPark);
  assert.equal(book.mayPark('HT-201-C', moveDay), expected.otherPermitMayPark);
});
