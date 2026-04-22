import { Router, type IRouter } from "express";
import { db, medicines } from "@workspace/db";
import { and, eq, ilike, or, desc } from "drizzle-orm";
import {
  ListMedicinesQueryParams,
  CreateMedicineBody,
} from "@workspace/api-zod";
import { randomUUID } from "crypto";
import { requireSession } from "../lib/session.js";

const router: IRouter = Router();

router.get("/medicines", async (req, res) => {
  const session = await requireSession(req, res);
  if (!session) return;
  const params = ListMedicinesQueryParams.parse(req.query);
  const conditions = [eq(medicines.hospitalId, params.hospitalId)];
  if (session.role === "patient") {
    if (!session.patientId) { res.json([]); return; }
    conditions.push(eq(medicines.patientId, session.patientId));
  }
  if (params.q) {
    const term = `%${params.q}%`;
    conditions.push(
      or(ilike(medicines.patientId, term), ilike(medicines.name, term))!,
    );
  }
  const rows = await db
    .select()
    .from(medicines)
    .where(and(...conditions))
    .orderBy(desc(medicines.createdAt));
  res.json(
    rows.map((r) => ({
      ...r,
      notes: r.notes ?? undefined,
      createdAt: r.createdAt.toISOString(),
    })),
  );
});

router.post("/medicines", async (req, res) => {
  const session = await requireSession(req, res);
  if (!session) return;
  const body = CreateMedicineBody.parse(req.body);
  if (session.role === "patient") {
    if (!session.patientId) { res.status(403).json({ error: "Your account is not linked to a patient profile" }); return; }
    body.patientId = session.patientId;
  }
  const id = randomUUID();
  await db.insert(medicines).values({ id, ...body });
  const row = await db
    .select()
    .from(medicines)
    .where(eq(medicines.id, id))
    .limit(1);
  res.json({
    ...row[0]!,
    notes: row[0]!.notes ?? undefined,
    createdAt: row[0]!.createdAt.toISOString(),
  });
});

export default router;
