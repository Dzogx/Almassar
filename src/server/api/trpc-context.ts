import { type NextRequest } from "next/server";
import { getAuthSession } from "@/server/auth";
import { db } from "@/server/db";

export async function createTRPCContext(_opts: { req: NextRequest }) {
  const session = await getAuthSession();

  return {
    db,
    session,
  };
}

export type TRPCContext = ReturnType<typeof createTRPCContext>;
