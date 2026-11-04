import { sql } from "@/db/client";

export const dynamic = "force-dynamic";

// Vercel sets these for Git deployments; they let `hosted.sh deploy` wait for its commit to go live.
const build = {
  commit: process.env.VERCEL_GIT_COMMIT_SHA ?? null,
  env: process.env.VERCEL_ENV ?? "local",
};

export async function GET() {
  try {
    await sql`select 1`;
    return Response.json({ status: "ok", db: "ok", ...build });
  } catch (e) {
    return Response.json({ status: "degraded", db: String(e), ...build }, { status: 503 });
  }
}
