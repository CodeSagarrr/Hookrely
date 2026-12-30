import { Router } from 'express';
import { authenticate } from '../middlewares/auth__middleware/authenticate.js';
import { verifyOrigin } from '../middlewares/verify-origin.js';
import { createEventOrDeliveryController, createReplayDeliveryController, getEventController, getFilterEventsController } from '../controllers/events/events.controller.js';
import { v1ApiRateLimit } from "../utils/rate_limiter/limiter.js";
import { EventsRequest } from "../validations/requests_validation.js";
import { SchemaParser } from "../validations/schemaParser.js";

const router = Router();

router.use(authenticate({ allow : ["session" , "apiKey"]}));
router.use(verifyOrigin);
router.use(v1ApiRateLimit);

router.post("/" , SchemaParser(EventsRequest), createEventOrDeliveryController);
router.get("/:id" , getEventController);
router.get("/" , getFilterEventsController);
router.post("/:id/replay" , createReplayDeliveryController);

export default router