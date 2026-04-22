import { Router, type IRouter } from "express";
import { db, healthRecords } from "@workspace/db";
import { and, eq, ilike, desc } from "drizzle-orm";
import {
  ListHealthRecordsQueryParams,
  CreateHealthRecordBody,
} from "@workspace/api-zod";
import { randomUUID } from "crypto";
import { requireSession } from "../lib/session.js";

const router: IRouter = Router();

router.get("/health-records", async (req, res) => {
  const session = await requireSession(req, res);
  if (!session) return;
  const params = ListHealthRecordsQueryParams.parse(req.query);
  const conditions = [eq(healthRecords.hospitalId, params.hospitalId)];
  if (session.role === "patient") {
    if (!session.patientId) { res.json([]); return; }
    conditions.push(eq(healthRecords.patientId, session.patientId));
  }
  if (params.q) {
    conditions.push(ilike(healthRecords.patientId, `%${params.q}%`));
  }
  const rows = await db
    .select()
    .from(healthRecords)
    .where(and(...conditions))
    .orderBy(desc(healthRecords.feedingDate), desc(healthRecords.feedingTime));
  res.json(
    rows.map((r) => ({
      ...r,
      notes: r.notes ?? undefined,
      createdAt: r.createdAt.toISOString(),
    })),
  );
});

router.post("/health-records", async (req, res) => {
  const session = await requireSession(req, res);
  if (!session) return;
  const body = CreateHealthRecordBody.parse(req.body);
  if (session.role === "patient") {
    if (!session.patientId) { res.status(403).json({ error: "Your account is not linked to a patient profile" }); return; }
    body.patientId = session.patientId;
  }
  const id = randomUUID();
  await db.insert(healthRecords).values({ id, ...body });
  const row = await db
    .select()
    .from(healthRecords)
    .where(eq(healthRecords.id, id))
    .limit(1);
  res.json({
    ...row[0]!,
    notes: row[0]!.notes ?? undefined,
    createdAt: row[0]!.createdAt.toISOString(),
  });
});

export default router;
