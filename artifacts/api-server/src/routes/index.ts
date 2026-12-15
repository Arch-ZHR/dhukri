import { Router, type IRouter } from "express";
import healthRouter from "./health";
import danahRouter from "./danah";

const router: IRouter = Router();

router.use(healthRouter);
router.use(danahRouter);

export default router;
