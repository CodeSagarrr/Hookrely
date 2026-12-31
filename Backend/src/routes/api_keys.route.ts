import { Router } from 'express';
import { createApiKeyController, getApiKeysController, revokeApiKeyController } from '../controllers/api_keys/api_keys.controller.js';
import { authenticate } from '../middlewares/auth__middleware/authenticate.js';
import { verifyOrigin } from '../middlewares/verify-origin.js';
import { v1ApiRateLimit } from "../utils/rate_limiter/limiter.js";
import zod from 'zod';
import { SchemaParser } from '../validations/schemaParser.js';

const router = Router();

router.use(authenticate({ allow : ["session"]}));
router.use(verifyOrigin);
router.use(v1ApiRateLimit);

const TenatNameInput = zod.string({ error : "Invalid tenant name format!"}).trim().min(3 , { error : "Name should be atleast 3 chars!"}).max(20 , { error : "Name should be maximum 20 chars!"})

router.post("/" ,SchemaParser(TenatNameInput) ,createApiKeyController);
router.get("/" , getApiKeysController);
router.patch("/:api_id" , revokeApiKeyController);

export default router