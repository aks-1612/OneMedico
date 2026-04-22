import { Router, type IRouter } from "express";
import healthRouter from "./health";
import hospitalsRouter from "./hospitals";
import authRouter from "./auth";
import patientsRouter from "./patients";
import medicinesRouter from "./medicines";
import healthRecordsRouter from "./healthRecords";
import appointmentsRouter from "./appointments";
import emergencyRouter from "./emergency";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(hospitalsRouter);
router.use(authRouter);
router.use(patientsRouter);
router.use(medicinesRouter);
router.use(healthRecordsRouter);
router.use(appointmentsRouter);
router.use(emergencyRouter);
router.use(dashboardRouter);

export default router;
