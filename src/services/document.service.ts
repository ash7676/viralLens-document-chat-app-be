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

export const documentUpload = async ({ userId, file }: uploadDocumentInput): Promise<{ storageKey: string }> => {
  if (!isValidPdf(file.buffer)) {
    throw new Error("INVALID_PDF");
  }

  const storageKey = `${userId}/${randomUUID()}.pdf`;
  const { error } = await supabase.storage
    .from("documents")
    .upload(storageKey, file.buffer, {
      contentType: "application//pdf",
      upsert: false,
    });
  if (error) {
    throw new Error(`FILE UPLOAD FAILED: ${error.message}`);
  }
  return { storageKey };
};
