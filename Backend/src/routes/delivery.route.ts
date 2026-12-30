import { Router } from 'express';
import { authenticate } from '../middlewares/auth__middleware/authenticate.js';
import { verifyOrigin } from '../middlewares/verify-origin.js';
import { getFilterDeliveriesController, getOneDeliveryController } from '../controllers/deliveries/deliveries.controller.js';
import { v1ApiRateLimit } from "../utils/rate_limiter/limiter.js";

const router = Router();

router.use(authenticate({ allow : ["session" , "apiKey"]}));
router.use(verifyOrigin);
router.use(v1ApiRateLimit);

router.get("/" , getFilterDeliveriesController);
router.get("/:id" , getOneDeliveryController);

export default router