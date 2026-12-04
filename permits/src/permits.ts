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
  plateHistory: { plate: string; start: string }[];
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
        this.effectivePlate(permit, today) === plate &&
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

  /** Moves a paid permit to another vehicle registered to the same holder and address. */
  move(
    permitId: number,
    plate: string,
    resident: string,
    today: string,
  ): Result {
    const permit = this.permits.find((candidate) => candidate.id === permitId);
    if (!permit)
      return { ok: false, reason: `No permit ${permitId}.` };
    if (resident !== permit.holder)
      return { ok: false, reason: 'Only the permit holder may move this permit.' };
    if (!permit.paid)
      return { ok: false, reason: 'Only paid permits may be moved.' };
    if (today < permit.start)
      return { ok: false, reason: 'The move date cannot be before the permit start.' };
    if (today >= permit.end)
      return { ok: false, reason: 'Expired permits cannot be moved.' };
    const effectivePlate = this.effectivePlate(permit, today);
    if (plate === effectivePlate)
      return { ok: false, reason: 'The permit is already for this vehicle.' };
    if (
      !this.registers.keeps(resident, plate) ||
      !this.registers.livesAt(resident, permit.address)
    )
      return {
        ok: false,
        reason: 'The vehicle is not registered to the permit holder at this address.',
      };

    permit.plate = plate;
    permit.plateHistory.push({ plate, start: today });
    permit.plateHistory.sort((left, right) => left.start.localeCompare(right.start));
    permit.plate = permit.plateHistory[permit.plateHistory.length - 1].plate;
    return { ok: true, permit };
  }

  /** Whether any permit lets the plate park on `day`. */
  mayPark(plate: string, day: string): boolean {
    return this.permits.some((permit) => {
      if (!isValid(permit, day))
        return false;

      const currentPlate = this.effectivePlate(permit, day);
      return currentPlate === plate;
    });
  }

  private effectivePlate(permit: Permit, day: string): string | undefined {
    return permit.plateHistory
      .filter((period) => period.start <= day)
      .at(-1)?.plate;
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
      plateHistory: [{ plate: request.plate, start: request.start }],
    };
    this.permits.push(permit);
    return { ok: true, permit };
  }
}
