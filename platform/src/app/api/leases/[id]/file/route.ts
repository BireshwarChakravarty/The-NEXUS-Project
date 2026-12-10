import { getCurrentUser } from "@/lib/auth/session";
import { getLeaseBytes } from "@/lib/dal/documents";
import { NotFoundError } from "@/lib/auth/roles";

/** Streams a stored lease PDF to signed-in members of the owning brokerage. */
export async function GET(_req: Request, ctx: RouteContext<"/api/leases/[id]/file">) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const { id } = await ctx.params;
  try {
    const { content, filename } = await getLeaseBytes(user, id);
    return new Response(new Uint8Array(content), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${filename.replace(/[^\w.\- ]/g, "_")}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    if (err instanceof NotFoundError) return new Response("Not found", { status: 404 });
    throw err;
  }
}
