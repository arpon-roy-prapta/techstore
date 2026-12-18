// Builds the Express app: security middleware, routes and error handling.
import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import { env } from "./config/env.js";
import apiRoutes from "./routes/index.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";

export const app = express();

app.use(helmet()); // secure HTTP headers
app.use(cors({ origin: env.CLIENT_URL, credentials: true })); // only our client, with cookies
app.use(express.json({ limit: "1mb" })); // read JSON bodies
app.use(cookieParser()); // read cookies (JWT will live in an httpOnly cookie)

app.use("/api", apiRoutes);

// These two must come last
app.use(notFound);
app.use(errorHandler);
