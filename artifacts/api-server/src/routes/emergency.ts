import { Router, type IRouter } from "express";
import { db, emergencyInfo } from "@workspace/db";
import { and, eq, ilike, desc } from "drizzle-orm";
import {
  ListEmergencyInfoQueryParams,
  CreateEmergencyInfoBody,
} from "@workspace/api-zod";
import { randomUUID } from "crypto";

const router: IRouter = Router();

router.get("/emergency-info", async (req, res) => {
  const params = ListEmergencyInfoQueryParams.parse(req.query);
  const conditions = [eq(emergencyInfo.hospitalId, params.hospitalId)];
  if (params.q) {
    conditions.push(ilike(emergencyInfo.patientId, `%${params.q}%`));
  }
  const rows = await db
    .select()
    .from(emergencyInfo)
    .where(and(...conditions))
    .orderBy(desc(emergencyInfo.createdAt));
  res.json(
    rows.map((r) => ({
      ...r,
      allergies: r.allergies ?? undefined,
      chronicDiseases: r.chronicDiseases ?? undefined,
      createdAt: r.createdAt.toISOString(),
    })),
  );
});

router.post("/emergency-info", async (req, res) => {
  const body = CreateEmergencyInfoBody.parse(req.body);
  const id = randomUUID();
  await db.insert(emergencyInfo).values({ id, ...body });
  const row = await db
    .select()
    .from(emergencyInfo)
    .where(eq(emergencyInfo.id, id))
    .limit(1);
  res.json({
    ...row[0]!,
    allergies: row[0]!.allergies ?? undefined,
    chronicDiseases: row[0]!.chronicDiseases ?? undefined,
    createdAt: row[0]!.createdAt.toISOString(),
  });
});

export default router;
