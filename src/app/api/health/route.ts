import { connection } from "next/server";
import { db } from "@/lib/db";

/** Sonde de santé (healthcheck Docker) : l'app répond et la base aussi. */
export async function GET() {
  await connection();
  try {
    await db.$queryRaw`SELECT 1`;
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ ok: false }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
