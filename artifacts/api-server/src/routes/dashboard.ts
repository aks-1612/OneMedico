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
import { and, eq, desc } from "drizzle-orm";
import { GetDashboardSummaryQueryParams } from "@workspace/api-zod";
import { requireSession } from "../lib/session.js";

const router: IRouter = Router();

router.get("/dashboard/summary", async (req, res) => {
  const session = await requireSession(req, res);
  if (!session) return;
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
  const isPatient = session.role === "patient";
  const pid = session.patientId;
  if (isPatient && !pid) {
    res.json({
      hospital: hospitalRow[0],
      counts: { patients: 0, medicines: 0, records: 0, appointments: 0, emergency: 0 },
      patients: [], medicines: [], records: [], appointments: [], emergency: [],
    });
    return;
  }
  const [pat, med, rec, app, em] = await Promise.all([
    db.select().from(patients).where(isPatient ? and(eq(patients.hospitalId, params.hospitalId), eq(patients.id, pid!)) : eq(patients.hospitalId, params.hospitalId)).orderBy(desc(patients.createdAt)),
    db.select().from(medicines).where(isPatient ? and(eq(medicines.hospitalId, params.hospitalId), eq(medicines.patientId, pid!)) : eq(medicines.hospitalId, params.hospitalId)).orderBy(desc(medicines.createdAt)),
    db.select().from(healthRecords).where(isPatient ? and(eq(healthRecords.hospitalId, params.hospitalId), eq(healthRecords.patientId, pid!)) : eq(healthRecords.hospitalId, params.hospitalId)).orderBy(desc(healthRecords.feedingDate)),
    db.select().from(appointments).where(isPatient ? and(eq(appointments.hospitalId, params.hospitalId), eq(appointments.patientId, pid!)) : eq(appointments.hospitalId, params.hospitalId)).orderBy(desc(appointments.date)),
    db.select().from(emergencyInfo).where(isPatient ? and(eq(emergencyInfo.hospitalId, params.hospitalId), eq(emergencyInfo.patientId, pid!)) : eq(emergencyInfo.hospitalId, params.hospitalId)).orderBy(desc(emergencyInfo.createdAt)),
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
