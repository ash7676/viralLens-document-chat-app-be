import express, { type ErrorRequestHandler } from "express";
import requestLogger from "./middleware/requestLogger.js";
import authRoutes from "./routes/auth.routes.js";
import documentRoutes from "./routes/document.routes.js"
const app = express();
import cookieParser from "cookie-parser";

app.use(requestLogger);
app.use(express.json());
app.use(cookieParser());

app.get("/health", (_req, res) => {
  res.status(200).json({
    status: "success",
    message: "ViralLens backend is running",
  });
});

app.use("/auth", authRoutes);
app.use("/documents",documentRoutes)
const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  const status =
    typeof error === "object" && error !== null
      ? ("statusCode" in error ? error.statusCode : undefined) ??
        ("status" in error ? error.status : undefined)
      : undefined;
  const statusCode =
    typeof status === "number" &&
    Number.isInteger(status) &&
    status >= 400 &&
    status < 600
      ? status
      : 500;

  if (statusCode >= 500) {
    console.error(error);
  }

  res.status(statusCode).json({
    status: "error",
    message:
      statusCode < 500 && error instanceof Error
        ? error.message
        : "Internal server error",
  });
};

app.use(errorHandler);

export default app;