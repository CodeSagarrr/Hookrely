import session from "express-session";
import dotenv from "dotenv";
import { PostgresSessionStore } from "./postgres-session-store.js";
import pool from "./db.js";
dotenv.config();
const store = new PostgresSessionStore(pool);
export const sessionConfig = session({
    name: "Hookrely.sid",
    secret: process.env.SESSION_SECRET,
    store,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    }
});
//# sourceMappingURL=session.js.map