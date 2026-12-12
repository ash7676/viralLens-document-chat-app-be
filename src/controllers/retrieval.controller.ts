import type { NextFunction, Response } from "express";
import { prisma } from "../lib/prisma.js";
import type { AuthenticatedRequest } from "../middleware/authenticate.js";
import { generateEmbeddings } from "../services/embedding.service.js";
import { retrieveRelevantChunks } from "../services/retrieval.service.js";
import { generateAnswer } from "../services/answer-generation.service.js";

export const queryDocument = async (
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
    const question: unknown = req.body?.question;
    if (typeof documentId !== "string" || !documentId.trim()) {
      return res.status(400).json({
        status: "error",
        message: "documentId is required",
      });
    }

    if (typeof question !== "string" || !question.trim()) {
      return res.status(400).json({
        status: "error",
        message: "question must be a non-empty string",
      });
    }

    const document = await prisma.document.findFirst({
      where: { id: documentId, userId: req.userId },
      select: { id: true },
    });

    if (!document) {
      return res.status(404).json({
        status: "error",
        message: "Document not found",
      });
    }

    const [queryEmbedding] = await generateEmbeddings(
      [question.trim()],
      "query",
    );
    if (!queryEmbedding) {
      throw new Error("QUERY_EMBEDDING_NOT_RETURNED");
    }

    const chunks = await retrieveRelevantChunks(
      req.userId,
      documentId,
      queryEmbedding,
    );
    console.log("retireved relevant chunks---", chunks);

    const result = await generateAnswer({
      question: question.trim(),
      chunks,
    });

    return res.status(200).json({
      status: "success",
      data: {
        documentId,
        question: question.trim(),
        answer: result.answer,
        citations: result.citations,
      },
    });
  } catch (error) {
    next(error);
  }
};
