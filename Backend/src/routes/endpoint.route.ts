import { Router } from "express";
import { authenticate } from "../middlewares/auth__middleware/authenticate.js";
import { verifyOrigin } from "../middlewares/verify-origin.js";
import {
  createEndpointController,
  getEndpointByIdController,
  getEndpointsController,
  rotatingSecretController,
  updateEndpointController,
} from "../controllers/endpoints/endpoint.controller.js";
import { v1ApiRateLimit } from "../utils/rate_limiter/limiter.js";
import { EndpointRequests } from "../validations/requests_validation.js";
import { SchemaParser } from "../validations/schemaParser.js";

const router = Router();

router.use(authenticate({ allow: ["session", "apiKey"] }));
router.use(verifyOrigin);
router.use(v1ApiRateLimit);

router.post("/", SchemaParser(EndpointRequests), createEndpointController);
router.get("/", getEndpointsController);
router.get("/:id", getEndpointByIdController);
router.patch("/:id", updateEndpointController);
router.post("/:id", rotatingSecretController);

export default router;
