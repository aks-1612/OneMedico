import { Router, type IRouter } from "express";
import { db, users, userHospitals, hospitals } from "@workspace/db";
import { eq, inArray } from "drizzle-orm";
import { RegisterBody, LoginBody } from "@workspace/api-zod";
import { randomUUID } from "crypto";

const router: IRouter = Router();

declare module "express-serve-static-core" {
  interface Request {}
}

const SESSION_COOKIE = "om_session";

async function loadSessionUser(userId: string) {
  const u = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (u.length === 0) return null;
  const links = await db
    .select({ hospitalId: userHospitals.hospitalId })
    .from(userHospitals)
    .where(eq(userHospitals.userId, userId));
  const hospitalIds = links.map((l) => l.hospitalId);
  const hs =
    hospitalIds.length > 0
      ? await db.select().from(hospitals).where(inArray(hospitals.id, hospitalIds))
      : [];
  return {
    user: {
      id: u[0]!.id,
      username: u[0]!.username,
      fullName: u[0]!.fullName,
      email: u[0]!.email,
      role: u[0]!.role as "admin" | "doctor" | "nurse" | "patient",
      patientId: u[0]!.patientId ?? null,
      contact: u[0]!.contact ?? null,
      address: u[0]!.address ?? null,
      hospitalIds,
    },
    hospitals: hs,
  };
}

router.post("/auth/register", async (req, res) => {
  const body = RegisterBody.parse(req.body);
  const existing = await db
    .select()
    .from(users)
    .where(eq(users.username, body.username))
    .limit(1);
  if (existing.length > 0) {
    res.status(400).json({ error: "Username already taken" });
    return;
  }
  const hospitalRow = await db
    .select()
    .from(hospitals)
    .where(eq(hospitals.id, body.hospitalId))
    .limit(1);
  if (hospitalRow.length === 0) {
    res.status(400).json({ error: "Invalid hospital" });
    return;
  }
  const id = randomUUID();
  await db.insert(users).values({
    id,
    username: body.username,
    fullName: body.fullName,
    email: body.email,
    password: body.password,
    role: body.role,
    contact: body.contact,
    address: body.address,
  });
  await db.insert(userHospitals).values({ userId: id, hospitalId: body.hospitalId });
  res.cookie(SESSION_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });
  const session = await loadSessionUser(id);
  res.json(session);
});

router.post("/auth/login", async (req, res) => {
  const body = LoginBody.parse(req.body);
  const u = await db
    .select()
    .from(users)
    .where(eq(users.username, body.username))
    .limit(1);
  if (u.length === 0 || u[0]!.password !== body.password) {
    res.status(401).json({ error: "Invalid username or password" });
    return;
  }
  if (u[0]!.role !== body.role) {
    res.status(401).json({ error: "Role does not match this user" });
    return;
  }
  const links = await db
    .select({ hospitalId: userHospitals.hospitalId })
    .from(userHospitals)
    .where(eq(userHospitals.userId, u[0]!.id));
  const linkedIds = links.map((l) => l.hospitalId);
  if (!linkedIds.includes(body.hospitalId)) {
    res.status(401).json({ error: "User is not linked to this hospital" });
    return;
  }
  res.cookie(SESSION_COOKIE, u[0]!.id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });
  const session = await loadSessionUser(u[0]!.id);
  res.json(session);
});

router.post("/auth/logout", (_req, res) => {
  res.clearCookie(SESSION_COOKIE, { path: "/" });
  res.json({ ok: true });
});

router.get("/auth/me", async (req, res) => {
  const id = req.cookies?.[SESSION_COOKIE];
  if (!id) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const session = await loadSessionUser(id);
  if (!session) {
    res.status(401).json({ error: "Session expired" });
    return;
  }
  res.json(session);
});

export default router;
