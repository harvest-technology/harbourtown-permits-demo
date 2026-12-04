// Parking permits for Harbourtown residents. Amounts are in euro cents, dates are ISO days.
import type { Registers } from './registers.ts';

export const FIRST_PERMIT = 6000;
export const SECOND_PERMIT = 12000;
export const PER_ADDRESS = 2;
export const MONTHS = 12;

export type Permit = {
  id: number;
  holder: string;
  address: string;
  plate: string;
  start: string;
  end: string;
  price: number;
  paid: boolean;
  /** The plates this permit has covered, oldest first, each from the day it took over. */
  plates: { plate: string; from: string }[];
};

export type Request = { resident: string; address: string; plate: string };

export type Result =
  { ok: true; permit: Permit } | { ok: false; reason: string };

/** The day `months` months after `day`, as an ISO day. */
export function addMonths(day: string, months: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + months);
  return date.toISOString().slice(0, 10);
}

/** The plate the permit covered on `day`. `plate` is the current one. */
export function plateOn(permit: Permit, day: string): string {
  let plate = permit.plates[0]?.plate ?? permit.plate;
  for (const entry of permit.plates) if (entry.from <= day) plate = entry.plate;
  return plate;
}

/** Whether the permit lets its plate park on `day`. */
export const isValid = (permit: Permit, day: string): boolean =>
  permit.paid && permit.start <= day && day < permit.end;

export class PermitBook {
  readonly permits: Permit[] = [];
  private registers: Registers;

  constructor(registers: Registers) {
    this.registers = registers;
  }

  /** Requests a permit, or renews the resident's permit for the same plate. Unpaid until paid. */
  request(request: Request, today: string): Result {
    const { resident, address, plate } = request;
    if (!this.registers.livesAt(resident, address))
      return { ok: false, reason: 'You are not registered at this address.' };
    if (!this.registers.keeps(resident, plate))
      return { ok: false, reason: 'This vehicle is not registered to you.' };

    const current = this.permits.find(
      (permit) =>
        permit.holder === resident &&
        permit.plate === plate &&
        isValid(permit, today),
    );
    if (current) {
      // A renewal starts when the current permit ends, so no paid month is lost.
      return this.issue({ ...request, start: current.end }, current.price);
    }

    const atAddress = this.permits.filter(
      (permit) => permit.address === address && isValid(permit, today),
    );
    if (atAddress.length >= PER_ADDRESS)
      return {
        ok: false,
        reason: `An address can have at most ${PER_ADDRESS} permits.`,
      };
    const price = atAddress.length === 0 ? FIRST_PERMIT : SECOND_PERMIT;
    return this.issue({ ...request, start: today }, price);
  }

  /** Marks a permit as paid. Only a paid permit is valid. */
  pay(id: number): void {
    const permit = this.permits.find((candidate) => candidate.id === id);
    if (!permit) throw new Error(`No permit ${id}`);
    permit.paid = true;
  }

  /**
   * Moves a permit to another vehicle of its holder, from `today` on. The permit keeps its
   * end date and price, and its renewals for the old plate move with it. See specs/move-permit.md.
   */
  move(
    permitId: number,
    plate: string,
    resident: string,
    today: string,
  ): Result {
    const permit = this.permits.find((candidate) => candidate.id === permitId);
    if (!permit) return { ok: false, reason: 'No such permit.' };
    if (permit.holder !== resident)
      return { ok: false, reason: 'Only the permit holder can move it.' };
    if (!this.registers.livesAt(resident, permit.address))
      return { ok: false, reason: 'You are not registered at this address.' };
    if (!this.registers.keeps(resident, plate))
      return { ok: false, reason: 'This vehicle is not registered to you.' };
    if (!isValid(permit, today))
      return {
        ok: false,
        reason: 'Only a paid permit that is valid today can be moved.',
      };
    const oldPlate = plateOn(permit, today);
    if (plate === oldPlate)
      return { ok: false, reason: 'The permit is already for this vehicle.' };
    // Open question in the spec: until the team decides, refuse.
    if (this.mayPark(plate, today))
      return { ok: false, reason: 'This vehicle already has a valid permit.' };

    const renewals = this.permits.filter(
      (candidate) =>
        candidate.holder === permit.holder &&
        candidate.address === permit.address &&
        candidate.plate === oldPlate &&
        candidate.start >= permit.end,
    );
    for (const moved of [permit, ...renewals]) {
      moved.plate = plate;
      moved.plates.push({ plate, from: today });
    }
    return { ok: true, permit };
  }

  /** Whether any permit lets the plate park on `day`. */
  mayPark(plate: string, day: string): boolean {
    return this.permits.some(
      (permit) => plateOn(permit, day) === plate && isValid(permit, day),
    );
  }

  private issue(request: Request & { start: string }, price: number): Result {
    const permit: Permit = {
      id: this.permits.length + 1,
      holder: request.resident,
      address: request.address,
      plate: request.plate,
      start: request.start,
      end: addMonths(request.start, MONTHS),
      price,
      paid: false,
      plates: [{ plate: request.plate, from: request.start }],
    };
    this.permits.push(permit);
    return { ok: true, permit };
  }
}
