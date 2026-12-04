import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addMonths, isValid, PermitBook, plateOn } from '../src/permits.ts';
import { harbourtown } from '../src/registers.ts';

const today = '2026-11-02';

test('addMonths keeps the day of the month', () => {
  assert.equal(addMonths('2026-11-02', 12), '2027-11-02');
  assert.equal(addMonths('2026-03-15', 1), '2026-04-15');
});

test('a permit is valid from its start until the day before its end, once paid', () => {
  const book = new PermitBook(harbourtown);
  const result = book.request(
    { resident: 'R-1001', address: 'Kadeweg 4', plate: 'HT-101-A' },
    today,
  );
  assert(result.ok);
  assert.equal(isValid(result.permit, today), false);
  book.pay(result.permit.id);
  assert.equal(isValid(result.permit, today), true);
  assert.equal(isValid(result.permit, '2027-11-01'), true);
  assert.equal(isValid(result.permit, '2027-11-02'), false);
});

test('paying an unknown permit is an error', () => {
  const book = new PermitBook(harbourtown);
  assert.throws(() => book.pay(99), /No permit 99/);
});

// Moving a permit: the cases the acceptance examples in test/acceptance/move.test.ts leave out.

/** A book where R-1001 holds a permit for HT-101-A, requested on `today` and paid. */
function movable() {
  const book = new PermitBook(harbourtown);
  const result = book.request(
    { resident: 'R-1001', address: 'Kadeweg 4', plate: 'HT-101-A' },
    today,
  );
  assert(result.ok);
  book.pay(result.permit.id);
  return { book, permit: result.permit };
}

test('moving an unknown permit is refused', () => {
  const book = new PermitBook(harbourtown);
  assert.deepEqual(book.move(99, 'HT-102-B', 'R-1001', today), {
    ok: false,
    reason: 'No such permit.',
  });
});

test('a moved permit keeps its id and remembers its plates', () => {
  const { book, permit } = movable();
  const moved = book.move(permit.id, 'HT-102-B', 'R-1001', '2026-11-05');
  assert(moved.ok);
  assert.equal(moved.permit.id, permit.id);
  assert.equal(moved.permit.plate, 'HT-102-B');
  assert.equal(plateOn(moved.permit, '2026-11-04'), 'HT-101-A');
  assert.equal(plateOn(moved.permit, '2026-11-05'), 'HT-102-B');
  assert.equal(book.permits.length, 1);
});

test('moving a permit to the plate it already has is refused', () => {
  const { book, permit } = movable();
  assert.equal(book.move(permit.id, 'HT-101-A', 'R-1001', '2026-11-05').ok, false);
});

test('moving to a plate that already has a valid permit is refused', () => {
  const book = new PermitBook(harbourtown);
  const ids = ['HT-101-A', 'HT-102-B'].map((plate) => {
    const result = book.request({ resident: 'R-1001', address: 'Kadeweg 4', plate }, today);
    assert(result.ok);
    book.pay(result.permit.id);
    return result.permit.id;
  });
  assert.equal(book.move(ids[0]!, 'HT-102-B', 'R-1001', '2026-11-05').ok, false);
  assert.equal(book.mayPark('HT-101-A', '2026-11-05'), true);
});

test('a holder no longer registered at the address may not move the permit', () => {
  let living = true;
  const registers = {
    livesAt: (resident: string, address: string) =>
      living && harbourtown.livesAt(resident, address),
    keeps: harbourtown.keeps,
  };
  const book = new PermitBook(registers);
  const result = book.request(
    { resident: 'R-1001', address: 'Kadeweg 4', plate: 'HT-101-A' },
    today,
  );
  assert(result.ok);
  book.pay(result.permit.id);
  living = false;
  assert.equal(book.move(result.permit.id, 'HT-102-B', 'R-1001', '2026-11-05').ok, false);
});

test('a renewal that has not started yet cannot be moved itself', () => {
  const { book } = movable();
  const renewal = book.request(
    { resident: 'R-1001', address: 'Kadeweg 4', plate: 'HT-101-A' },
    '2027-10-01',
  );
  assert(renewal.ok);
  book.pay(renewal.permit.id);
  assert.equal(book.move(renewal.permit.id, 'HT-102-B', 'R-1001', '2027-10-05').ok, false);
});

for (const paid of [true, false]) {
  test(`${paid ? 'a paid' : 'an unpaid'} renewal moves along with the permit`, () => {
    const { book, permit } = movable();
    const renewal = book.request(
      { resident: 'R-1001', address: 'Kadeweg 4', plate: 'HT-101-A' },
      '2027-10-01',
    );
    assert(renewal.ok);
    if (paid) book.pay(renewal.permit.id);

    assert(book.move(permit.id, 'HT-102-B', 'R-1001', '2027-10-05').ok);
    assert.equal(renewal.permit.plate, 'HT-102-B');
    if (!paid) book.pay(renewal.permit.id);
    assert.equal(book.mayPark('HT-102-B', '2027-11-02'), true);
    assert.equal(book.mayPark('HT-101-A', '2027-11-02'), false);
  });
}
