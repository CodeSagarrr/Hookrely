import { Router } from 'express';
import { createApiKeyController, getApiKeysController, revokeApiKeyController } from '../controllers/api_keys/keyController.js';
import { authenticate } from '../middlewares/auth__middleware/authenticate.js';
import { verifyOrigin } from '../middlewares/verify-origin.js';
const router = Router();
router.use(authenticate({ allow: ["session"] }));
router.use(verifyOrigin);
router.post("/", createApiKeyController);
router.get("/", getApiKeysController);
router.patch("/:api_id", revokeApiKeyController);
export default router;
//# sourceMappingURL=api_keys.route.js.map