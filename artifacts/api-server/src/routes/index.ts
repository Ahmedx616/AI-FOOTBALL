import { Router, type IRouter } from "express";
import healthRouter from "./health";
import fixturesRouter from "./fixtures/index.js";
import leaguesRouter from "./leagues/index.js";
import predictionsRouter from "./predictions/index.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use(fixturesRouter);
router.use(leaguesRouter);
router.use(predictionsRouter);

export default router;
