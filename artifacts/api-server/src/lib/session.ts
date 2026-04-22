import type { Request, Response } from "express";
import { db, users } from "@workspace/db";
import { eq } from "drizzle-orm";

const SESSION_COOKIE = "om_session";

export type SessionUser = {
  id: string;
  username: string;
  fullName: string;
  email: string;
  role: "admin" | "doctor" | "nurse" | "patient";
  patientId: string | null;
};

export async function getSessionUser(req: Request): Promise<SessionUser | null> {
  const id = req.cookies?.[SESSION_COOKIE];
  if (!id) return null;
  const u = await db.select().from(users).where(eq(users.id, id)).limit(1);
  if (u.length === 0) return null;
  const row = u[0]!;
  return {
    id: row.id,
    username: row.username,
    fullName: row.fullName,
    email: row.email,
    role: row.role as SessionUser["role"],
    patientId: row.patientId ?? null,
  };
}

export async function requireSession(req: Request, res: Response): Promise<SessionUser | null> {
  const user = await getSessionUser(req);
  if (!user) {
    res.status(401).json({ error: "Not authenticated" });
    return null;
  }
  return user;
}
