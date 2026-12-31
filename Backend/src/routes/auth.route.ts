import { Router } from 'express';
import { createLoginController, createTenantController, getUserController, logoutUserController } from '../controllers/auth/auth.controller.js';
import { authenticate } from '../middlewares/auth__middleware/authenticate.js';
import { verifyOrigin } from '../middlewares/verify-origin.js';
import { loginIpRateLimit , signupIpRateLimit } from "../utils/rate_limiter/limiter.js";
import { SignUpAuthSchema , SignInAuthSchema } from '../validations/requests_validation.js';
import { SchemaParser } from '../validations/schemaParser.js';

const router = Router();

router.use(verifyOrigin);

router.post("/signup" , signupIpRateLimit , SchemaParser(SignUpAuthSchema) , createTenantController);
router.post("/login", loginIpRateLimit , SchemaParser(SignInAuthSchema), createLoginController);
router.post("/logout",authenticate({ allow : ["session"]}), logoutUserController);
router.get("/me" , authenticate({ allow : ["session"]}) , getUserController);

export default router