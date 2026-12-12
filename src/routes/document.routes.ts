import { Router } from "express";
import authenticate from "../middleware/authenticate.js";
import upload from "../middleware/upload.js";
import {
  createDocument,
  getDocumentStatus,
} from "../controllers/document.controller.js";
import { queryDocument } from "../controllers/retrieval.controller.js";

const router = Router();

router.post("/:documentId/query", authenticate, queryDocument);
router.get("/:documentId/status", authenticate, getDocumentStatus);
router.post(
  "/",
  authenticate,
  upload.single("file"),
  createDocument,
);

export default router;