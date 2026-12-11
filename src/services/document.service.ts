import { randomUUID } from "crypto";
import { prisma } from "../lib/prisma.js";
import supabase from "../lib/supabase.js";
import type { Express } from "express";

interface uploadDocumentInput {
  userId: string;
  file: Express.Multer.File;
}

const isValidPdf = (buffer: Buffer): boolean => {
  return buffer.subarray(0, 5).toString() === "%PDF-";
};

export const documentUpload = async ({ userId, file }: uploadDocumentInput) => {
  if (!isValidPdf(file.buffer)) {
    throw new Error("INVALID_PDF");
  }

  const storageKey = `${userId}/${randomUUID()}.pdf`;
  //upload pdf to supabase
  const { error } = await supabase.storage
    .from("documents")
    .upload(storageKey, file.buffer, {
      contentType: "application/pdf",
      upsert: false,
    });
  if (error) {
    throw new Error(`FILE UPLOAD FAILED: ${error.message}`);
  }

  try {
    const document = await prisma.document.create({
      data: {
        userId,
        title: file.originalname.replace(/\.pdf$/i, ""),
        versions: {
          create: {
            versionNumber: 1,
            originalFilename: file.originalname,
            mimeType: "application/pdf",
            sizeBytes: BigInt(file.size),
            storageKey,
            status: "PENDING",
            isCurrent: true,
          },
        },
      },
      include: {
        versions: true,
      },
    });
    return document;
  } catch (error) {
    //scenario where the db insertion fails- rollback supabse storage
    const { error: cleanupError } = await supabase.storage
      .from("documents")
      .remove([storageKey]);
    if (cleanupError) {
      console.log("Failed to clean up uploaded PDF:", cleanupError);
    }
    throw error;
  }
};
