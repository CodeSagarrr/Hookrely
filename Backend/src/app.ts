import express from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import cors from "cors";
import { httpLogger } from "./utils/httpLogger.js";
import { globalErrors } from "./middlewares/globalErrors.js";

// files
import authRouter from "./routes/auth.route.js";
import api_keysRouter from "./routes/api_keys.route.js";
import endpointRouter from "./routes/endpoint.route.js";
import eventRouter from "./routes/events.route.js";
import deliveryRoute from "./routes/delivery.route.js";
import helmet from "helmet";
import { sessionConfig } from "./configs/session.js";

const corsOptions = {
    origin : "http://localhost:3000",
    credentials : true,
    optionsSuccessStatus : 200
}

// configurations
dotenv.config();
const app = express()
app.set("trust proxy" , 1)
app.use(cors(corsOptions))
app.use(httpLogger)
app.use(express.json())
app.use(sessionConfig)
app.use(cookieParser())
app.use(express.urlencoded({ extended: true }));
app.use(helmet());


app.get("/health", (_req, res) => res.json({ status: "ok" }));
app.use("/v1/auth" , authRouter)
app.use("/v1/api-keys" , api_keysRouter)
app.use("/v1/endpoints" , endpointRouter)
app.use("/v1/events" , eventRouter)
app.use("/v1/deliveries" , deliveryRoute)

app.use(globalErrors)
export default app

