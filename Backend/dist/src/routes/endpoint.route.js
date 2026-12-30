import { Router } from 'express';
import { authenticate } from '../middlewares/auth__middleware/authenticate.js';
import { verifyOrigin } from '../middlewares/verify-origin.js';
import { createEndpointController, getEndpointByIdController, getEndpointsController, rotatingSecretController, updateEndpointController } from '../controllers/endpoints/endpoint.controller.js';
const router = Router();
router.use(authenticate({ allow: ["session", "apiKey"] }));
router.use(verifyOrigin);
router.post("/", createEndpointController);
router.get("/", getEndpointsController);
router.get("/:id", getEndpointByIdController);
router.patch("/:id", updateEndpointController);
router.post("/:id", rotatingSecretController);
export default router;
//# sourceMappingURL=endpoint.route.js.map