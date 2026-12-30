import { Router } from 'express';
import { authenticate } from '../middlewares/auth__middleware/authenticate.js';
import { verifyOrigin } from '../middlewares/verify-origin.js';
import { getFilterDeliveriesController, getOneDeliveryController } from '../controllers/deliveries/deliveries.controller.js';
const router = Router();
router.use(authenticate({ allow: ["session", "apiKey"] }));
router.use(verifyOrigin);
// router.post("/" , createEventOrDeliveryController);
router.get("/", getFilterDeliveriesController);
router.get("/:id", getOneDeliveryController);
export default router;
//# sourceMappingURL=delivery.route.js.map