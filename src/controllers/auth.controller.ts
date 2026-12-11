import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { signUpUser } from "../services/auth.service.js";

export const signUp = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { email, password } = req.body ?? {};
    if (
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        status: "error",
        message: "Email and password are missing",
      });
    }

    const user = await signUpUser({ email: email.trim(), password });

    //GENERATE TOKEN
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) throw new Error("JWT SECRET is not configured");
    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET!, {
      expiresIn: "1h",
    });

    res.cookie("accessToken", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 1000,
      path: "/",
    });

    return res.status(201).json({
      status: "success",
      data: user,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "EMAIL_ALREADY_EXISTS") {
      return res.status(409).json({
        status: "error",
        message: "An account with this email already exists",
      });
    }

    return next(error);
  }
};
