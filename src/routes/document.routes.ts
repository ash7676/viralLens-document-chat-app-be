import { Router } from "express";
import authenticate from "../middleware/authenticate.js";
import upload from "../middleware/upload.js";
import { createDocument } from "../controllers/document.controller.js";

const router = Router();

router.post(
  "/",
  authenticate,
  upload.single("file"),
  createDocument,
);

export default router;