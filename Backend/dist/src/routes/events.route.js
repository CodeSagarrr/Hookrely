import { Router } from 'express';
import { authenticate } from '../middlewares/auth__middleware/authenticate.js';
import { verifyOrigin } from '../middlewares/verify-origin.js';
import { createEventOrDeliveryController, createReplayDeliveryController, getEventController, getFilterEventsController } from '../controllers/events/events.controller.js';
const router = Router();
router.use(authenticate({ allow: ["session", "apiKey"] }));
router.use(verifyOrigin);
router.post("/", createEventOrDeliveryController);
router.get("/:id", getEventController);
router.get("/", getFilterEventsController);
router.post("/:id/replay", createReplayDeliveryController);
export default router;
//# sourceMappingURL=events.route.js.map