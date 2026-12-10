import type { Role } from "@/db/schema";

const RANK: Record<Role, number> = { viewer: 0, broker: 1, admin: 2 };

export function hasRole(actual: Role, required: Role): boolean {
  return RANK[actual] >= RANK[required];
}

/** Minimal tenant context every data-access call requires. */
export interface Ctx {
  userId: string;
  orgId: string;
  role: Role;
}

export class ForbiddenError extends Error {
  constructor(message = "You don't have permission to do that.") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export class NotFoundError extends Error {
  constructor(message = "Not found.") {
    super(message);
    this.name = "NotFoundError";
  }
}

export function assertRole(ctx: Ctx, required: Role) {
  if (!hasRole(ctx.role, required)) throw new ForbiddenError();
}
