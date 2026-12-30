import app from './app.js';
import { logger } from './utils/logger.js';
process.on("unhandledRejection", (err) => logger.fatal({ err }, "unhandledRejection"));
process.on("uncaughtException", (err) => { logger.fatal({ err }, "uncaughtException"); process.exit(1); });
const PORT = process.env.PORT || 8000;
app.listen(PORT, () => logger.info(`Server is running on port ${PORT}`));
//# sourceMappingURL=server.js.map