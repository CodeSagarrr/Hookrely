import express from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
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

// configurations
dotenv.config();
const app = express()
app.set("trust proxy" , 1)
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


// const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
// let isShuttingDown = false;

// async function main() {
//   // DB connection
//   async function connectToDatabase() {
//     const pool = new Pool({
//       connectionString: process.env.DATABASE_URL!,
//       max: 10,
//       idleTimeoutMillis: 30000,
//       connectionTimeoutMillis: 5000,
//     });

//     logger.info(`[Worker] Database initialized`);
//     return {
//       query: async (
//         sql: string,
//         values: (string | number | boolean)[],
//       ): Promise<QueryResult<any[]>> => pool.query(sql, values) || [],
//       disconnect: async (): Promise<void> => {
//         pool.end().catch((err) => {
//           logger.error(
//             `[Worker] Error closing database connection: ${err.message}`,
//           );
//         });
//       },
//     };
//   }

//   async function processNextJob() {
//     return true;
//   }

//   // start the worker loop
//   async function startWorkerLoop() {
//     logger.info(`[Worker] Starting worker loop`);
//     const db = await connectToDatabase();

//     while (!isShuttingDown) {
//       try {
//         const hadWork = await processNextJob();

//         // If no job was found, wait before checking again
//         if (!hadWork && !isShuttingDown) {
//           await sleep(3000);
//         }
//       } catch (fatalLoopError: any) {
//         // Prevents DB connection blips from crashing the worker
//         logger.error(
//           { fatalLoopError: fatalLoopError.message },
//           `Worker loop error`,
//         );
//         console.error("Worker loop error:", fatalLoopError);
//         await sleep(5000);
//       }
//     }

//     logger.info("[Worker] shut down cleanly.");
//     await db.disconnect();
//     process.exit(0)
//   }
// }

// above is my logic , and i just sent function below that fn i am calling my worker loops , current i havent implemented processNextJob ( next step to build it ) just for intiallization written as true 