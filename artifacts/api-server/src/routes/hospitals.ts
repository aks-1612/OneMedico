import { Router, type IRouter } from "express";
import { db, hospitals, userHospitals, users } from "@workspace/db";
import { eq } from "drizzle-orm";
import { ListHospitalsQueryParams } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/hospitals", async (req, res) => {
  const params = ListHospitalsQueryParams.parse(req.query);
  if (params.username) {
    const rows = await db
      .select({
        id: hospitals.id,
        name: hospitals.name,
        city: hospitals.city,
        address: hospitals.address,
      })
      .from(userHospitals)
      .innerJoin(users, eq(users.id, userHospitals.userId))
      .innerJoin(hospitals, eq(hospitals.id, userHospitals.hospitalId))
      .where(eq(users.username, params.username));
    res.json(rows);
    return;
  }
  const rows = await db.select().from(hospitals);
  res.json(rows);
});

export default router;
