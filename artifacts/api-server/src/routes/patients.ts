import { Router, type IRouter } from "express";
import { db, patients } from "@workspace/db";
import { and, eq, ilike, or, desc } from "drizzle-orm";
import {
  ListPatientsQueryParams,
  CreatePatientBody,
} from "@workspace/api-zod";
import { requireSession } from "../lib/session.js";

const router: IRouter = Router();

router.get("/patients", async (req, res) => {
  const session = await requireSession(req, res);
  if (!session) return;
  const params = ListPatientsQueryParams.parse(req.query);
  const conditions = [eq(patients.hospitalId, params.hospitalId)];
  if (session.role === "patient") {
    if (!session.patientId) { res.json([]); return; }
    conditions.push(eq(patients.id, session.patientId));
  }
  if (params.q) {
    const term = `%${params.q}%`;
    conditions.push(or(ilike(patients.fullName, term), ilike(patients.id, term))!);
  }
  const rows = await db
    .select()
    .from(patients)
    .where(and(...conditions))
    .orderBy(desc(patients.createdAt));
  res.json(
    rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })),
  );
});

router.post("/patients", async (req, res) => {
  const session = await requireSession(req, res);
  if (!session) return;
  if (session.role === "patient") {
    res.status(403).json({ error: "Patients cannot create patient records" });
    return;
  }
  const body = CreatePatientBody.parse(req.body);
  const existing = await db
    .select()
    .from(patients)
    .where(eq(patients.id, body.id))
    .limit(1);
  if (existing.length > 0) {
    res.status(400).json({ error: "Patient ID already exists" });
    return;
  }
  await db.insert(patients).values(body);
  const row = await db
    .select()
    .from(patients)
    .where(eq(patients.id, body.id))
    .limit(1);
  res.json({ ...row[0]!, createdAt: row[0]!.createdAt.toISOString() });
});

export default router;
