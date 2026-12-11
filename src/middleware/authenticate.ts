import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
export interface AuthenticatedRequest extends Request {
  userId?: string;
}

const authenticate = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const token = req.cookies?.accessToken;
    if (!token) {
      return res.status(401).json({
        status: "error",
        message: "authentication is required",
      });
    }
    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) throw new Error("JWT_SECRET is not configured!");
    const decoded = jwt.verify(token, jwtSecret);
    if (
      typeof decoded === "string" ||
      typeof decoded !== "object" ||
      typeof decoded.userId !== "string"
    ) {
      return res.status(400).json({
        status: "error",
        message: "Invalid authentication token",
      });
    }
    req.userId = decoded.userId;
    next();
  } catch (error) {
    if (
      error instanceof jwt.TokenExpiredError ||
      error instanceof jwt.JsonWebTokenError
    ) {
      return res.status(401).json({
        status: "error",
        message: "invalid or expired authentication token",
      });
    }
    next(error);
  }
};
export default authenticate;
