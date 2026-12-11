import type { RequestHandler } from "express";

const requestLogger: RequestHandler = (req, res, next) => {
  const startedAt = Date.now();

  res.on("finish", () => {
    const durationMs = Date.now() - startedAt;
    console.log(
      `${req.method} ${req.path} ${res.statusCode} ${durationMs}ms`,
    );
  });

  next();
};

export default requestLogger;
