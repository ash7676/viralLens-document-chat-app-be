import { processDocument } from "./../services/document-processing.service.js";
import type { Request, Response, NextFunction } from "express";
import { documentUpload } from "../services/document.service.js";
import { AuthenticatedRequest } from "../middleware/authenticate.js";
import { prisma } from "../lib/prisma.js";

export const createDocument = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    if (!req.userId) {
      return res.status(401).json({
        status: "error",
        message: "authentication required",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        status: "error",
        message: "Please upload a PDF file",
      });
    }

    const newDocument = await documentUpload({
      userId: req.userId,
      file: req.file,
    });
    const versionId = newDocument.versions[0].id;

    void processDocument(versionId).catch((error: unknown) => {
      console.error("DOCUMENT_PROCESSING_FAILED", error);
    });

    return res.status(202).json({
      status: "success",
      data: {
        ...newDocument,
        versions: newDocument.versions.map((version) => ({
          ...version,
          sizeBytes: version.sizeBytes.toString(),
        })),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getDocumentStatus = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    if (!req.userId) {
      return res.status(401).json({
        status: "error",
        message: "authentication required",
      });
    }

    const documentId = req.params.documentId;
    if (typeof documentId !== "string" || !documentId.trim()) {
      return res.status(400).json({
        status: "error",
        message: "documentId is required",
      });
    }

    const document = await prisma.document.findFirst({
      where: { id: documentId, userId: req.userId },
      select: {
        id: true,
        versions: {
          where: { isCurrent: true },
          select: { id: true, status: true },
          take: 1,
        },
      },
    });

    const version = document?.versions[0];
    if (!document || !version) {
      return res.status(404).json({
        status: "error",
        message: "Document not found",
      });
    }

    return res.status(200).json({
      status: "success",
      data: {
        id: document.id,
        status: version.status,
      },
    });
  } catch (error) {
    next(error);
  }
};
