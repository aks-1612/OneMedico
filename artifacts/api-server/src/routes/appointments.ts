import { Router, type IRouter } from "express";
import { db, appointments } from "@workspace/db";
import { and, eq, ilike, desc } from "drizzle-orm";
import {
  ListAppointmentsQueryParams,
  CreateAppointmentBody,
} from "@workspace/api-zod";
import { randomUUID } from "crypto";
import { requireSession } from "../lib/session.js";

const router: IRouter = Router();

router.get("/appointments", async (req, res) => {
  const session = await requireSession(req, res);
  if (!session) return;
  const params = ListAppointmentsQueryParams.parse(req.query);
  const conditions = [eq(appointments.hospitalId, params.hospitalId)];
  if (session.role === "patient") {
    if (!session.patientId) { res.json([]); return; }
    conditions.push(eq(appointments.patientId, session.patientId));
  }
  if (params.q) {
    conditions.push(ilike(appointments.patientId, `%${params.q}%`));
  }
  const rows = await db
    .select()
    .from(appointments)
    .where(and(...conditions))
    .orderBy(desc(appointments.date), desc(appointments.time));
  res.json(
    rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })),
  );
});

router.post("/appointments", async (req, res) => {
  const session = await requireSession(req, res);
  if (!session) return;
  const body = CreateAppointmentBody.parse(req.body);
  if (session.role === "patient") {
    if (!session.patientId) { res.status(403).json({ error: "Your account is not linked to a patient profile" }); return; }
    body.patientId = session.patientId;
  }
  const apptDateTime = new Date(`${body.date}T${body.time}:00`);
  if (Number.isNaN(apptDateTime.getTime()) || apptDateTime.getTime() < Date.now() - 60000) {
    res.status(400).json({ error: "Appointment must be in the future" });
    return;
  }
  const id = randomUUID();
  await db.insert(appointments).values({ id, ...body });
  const row = await db
    .select()
    .from(appointments)
    .where(eq(appointments.id, id))
    .limit(1);
  res.json({ ...row[0]!, createdAt: row[0]!.createdAt.toISOString() });
});

export default router;
