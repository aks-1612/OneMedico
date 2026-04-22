import { Router, type IRouter } from "express";
import {
  db,
  hospitals,
  patients,
  medicines,
  healthRecords,
  appointments,
  emergencyInfo,
} from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { GetDashboardSummaryQueryParams } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/dashboard/summary", async (req, res) => {
  const params = GetDashboardSummaryQueryParams.parse(req.query);
  const hospitalRow = await db
    .select()
    .from(hospitals)
    .where(eq(hospitals.id, params.hospitalId))
    .limit(1);
  if (hospitalRow.length === 0) {
    res.status(404).json({ error: "Hospital not found" });
    return;
  }
  const [pat, med, rec, app, em] = await Promise.all([
    db.select().from(patients).where(eq(patients.hospitalId, params.hospitalId)).orderBy(desc(patients.createdAt)),
    db.select().from(medicines).where(eq(medicines.hospitalId, params.hospitalId)).orderBy(desc(medicines.createdAt)),
    db.select().from(healthRecords).where(eq(healthRecords.hospitalId, params.hospitalId)).orderBy(desc(healthRecords.feedingDate)),
    db.select().from(appointments).where(eq(appointments.hospitalId, params.hospitalId)).orderBy(desc(appointments.date)),
    db.select().from(emergencyInfo).where(eq(emergencyInfo.hospitalId, params.hospitalId)).orderBy(desc(emergencyInfo.createdAt)),
  ]);

  res.json({
    hospital: hospitalRow[0],
    counts: {
      patients: pat.length,
      medicines: med.length,
      records: rec.length,
      appointments: app.length,
      emergency: em.length,
    },
    patients: pat.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })),
    medicines: med.map((r) => ({
      ...r,
      notes: r.notes ?? undefined,
      createdAt: r.createdAt.toISOString(),
    })),
    records: rec.map((r) => ({
      ...r,
      notes: r.notes ?? undefined,
      createdAt: r.createdAt.toISOString(),
    })),
    appointments: app.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })),
    emergency: em.map((r) => ({
      ...r,
      allergies: r.allergies ?? undefined,
      chronicDiseases: r.chronicDiseases ?? undefined,
      createdAt: r.createdAt.toISOString(),
    })),
  });
});

export default router;
