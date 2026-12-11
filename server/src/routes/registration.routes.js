
import { Router } from "express";
import { registrationListQuerySchema } from "@app/shared";
import { validateQuery } from "../middlewares/validate.js";
import {
  listRegistrations,
  getRegistration,
  exportRegistrations,
  exportRegistrationsExcel,
} from "../controllers/registration.controller.js";

const router = Router({ mergeParams: true });

router.get("/", validateQuery(registrationListQuerySchema), listRegistrations);
router.get("/export.csv", validateQuery(registrationListQuerySchema), exportRegistrations);
router.get("/export.xlsx", validateQuery(registrationListQuerySchema), exportRegistrationsExcel);
router.get("/:regId", getRegistration);

export default router;
