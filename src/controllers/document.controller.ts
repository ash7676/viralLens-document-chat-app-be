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
    await processDocument(newDocument.versions[0].id);

    const processedVersion = await prisma.documentVersion.findUniqueOrThrow({
      where: { id: newDocument.versions[0].id },
    });

    return res.status(201).json({
      status: "success",
      data: {
        ...newDocument,
        versions: newDocument.versions.map((version) => {
          const responseVersion =
            version.id === processedVersion.id ? processedVersion : version;
          return {
            ...responseVersion,
            sizeBytes: responseVersion.sizeBytes.toString(),
          };
        }),
      },
    });
  } catch (error) {
    next(error);
  }
};
