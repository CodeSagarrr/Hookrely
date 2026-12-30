import { Router } from 'express';
import { createLoginController, createTenantController, getUserController } from '../controllers/auth/auth.js';
import { authenticate } from '../middlewares/auth__middleware/authenticate.js';
import { verifyOrigin } from '../middlewares/verify-origin.js';
const router = Router();
router.use(verifyOrigin);
router.post("/signup", createTenantController);
router.post("/login", createLoginController);
router.get("/me", authenticate({ allow: ["session"] }), getUserController);
export default router;
//# sourceMappingURL=auth.route.js.map