import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addMonths, isValid, PermitBook } from '../src/permits.ts';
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

test('AC1: a paid permit moves from the old plate to the new plate', () => {
  const book = new PermitBook(harbourtown);
  const issued = book.request(
    { resident: 'R-1001', address: 'Kadeweg 4', plate: 'HT-101-A' },
    '2026-11-02',
  );
  assert(issued.ok);
  book.pay(issued.permit.id);

  assert.equal(book.mayPark('HT-101-A', '2026-11-04'), true);
  assert.equal(book.mayPark('HT-102-B', '2026-11-04'), false);

  const moved = book.move(
    issued.permit.id,
    'HT-102-B',
    'R-1001',
    '2026-11-05',
  );
  assert.equal(moved.ok, true);
  assert.equal(issued.permit.end, '2027-11-02');
  assert.equal(issued.permit.price, 6000);
  assert.equal(book.mayPark('HT-101-A', '2026-11-05'), false);
  assert.equal(book.mayPark('HT-102-B', '2026-11-05'), true);
});

test('a move refuses unpaid, wrong-owner, expired, and ineligible vehicles', () => {
  const book = new PermitBook(harbourtown);
  const unpaid = book.request(
    { resident: 'R-1001', address: 'Kadeweg 4', plate: 'HT-101-A' },
    '2026-11-02',
  );
  assert(unpaid.ok);
  assert.equal(
    book.move(unpaid.permit.id, 'HT-102-B', 'R-1001', '2026-11-05').ok,
    false,
  );
  book.pay(unpaid.permit.id);
  assert.equal(
    book.move(unpaid.permit.id, 'HT-102-B', 'R-1002', '2026-11-05').ok,
    false,
  );
  assert.equal(
    book.move(unpaid.permit.id, 'HT-201-C', 'R-1001', '2026-11-05').ok,
    false,
  );
  assert.equal(
    book.move(unpaid.permit.id, 'HT-101-A', 'R-1001', '2026-11-05').ok,
    false,
  );
  assert.equal(
    book.move(unpaid.permit.id, 'HT-102-B', 'R-1001', '2026-11-01').ok,
    false,
  );
  assert.equal(
    book.move(unpaid.permit.id, 'HT-102-B', 'R-1001', '2027-11-02').ok,
    false,
  );
  assert.equal(book.move(99, 'HT-102-B', 'R-1001', '2026-11-05').ok, false);
});

test('a paid permit may be moved repeatedly within its validity', () => {
  const book = new PermitBook(harbourtown);
  const issued = book.request(
    { resident: 'R-1001', address: 'Kadeweg 4', plate: 'HT-101-A' },
    '2026-11-02',
  );
  assert(issued.ok);
  book.pay(issued.permit.id);

  assert.equal(
    book.move(issued.permit.id, 'HT-102-B', 'R-1001', '2026-11-05').ok,
    true,
  );
  assert.equal(
    book.move(issued.permit.id, 'HT-101-A', 'R-1001', '2026-11-06').ok,
    true,
  );
  assert.equal(book.mayPark('HT-102-B', '2026-11-05'), true);
  assert.equal(book.mayPark('HT-102-B', '2026-11-06'), false);
  assert.equal(book.mayPark('HT-101-A', '2026-11-06'), true);
});

test('out-of-order repeated moves retain chronological plate history', () => {
  const book = new PermitBook(harbourtown);
  const issued = book.request(
    { resident: 'R-1001', address: 'Kadeweg 4', plate: 'HT-101-A' },
    '2026-11-02',
  );
  assert(issued.ok);
  book.pay(issued.permit.id);

  assert.equal(
    book.move(issued.permit.id, 'HT-102-B', 'R-1001', '2026-11-10').ok,
    true,
  );
  assert.equal(
    book.move(issued.permit.id, 'HT-101-A', 'R-1001', '2026-11-05').ok,
    false,
  );
  assert.equal(book.mayPark('HT-101-A', '2026-11-09'), true);
  assert.equal(book.mayPark('HT-102-B', '2026-11-09'), false);
  assert.equal(book.mayPark('HT-102-B', '2026-11-10'), true);

  const renewal = book.request(
    { resident: 'R-1001', address: 'Kadeweg 4', plate: 'HT-102-B' },
    '2027-10-01',
  );
  assert(renewal.ok);
  assert.equal(renewal.permit.start, '2027-11-02');
});

test('renewal lookup uses the plate effective on the renewal date', () => {
  const book = new PermitBook(harbourtown);
  const issued = book.request(
    { resident: 'R-1001', address: 'Kadeweg 4', plate: 'HT-101-A' },
    '2026-11-02',
  );
  assert(issued.ok);
  book.pay(issued.permit.id);
  assert.equal(
    book.move(issued.permit.id, 'HT-102-B', 'R-1001', '2026-11-10').ok,
    true,
  );

  const oldPlateRenewal = book.request(
    { resident: 'R-1001', address: 'Kadeweg 4', plate: 'HT-101-A' },
    '2026-11-06',
  );
  assert(oldPlateRenewal.ok);
  assert.equal(oldPlateRenewal.permit.start, '2027-11-02');
});
