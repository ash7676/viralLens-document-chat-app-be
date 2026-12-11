import { prisma } from "../lib/prisma.js";
import supabase from "../lib/supabase.js";
import { extractPdfContent } from "./pdf-extraction.service.js";
import { chunkPageText } from "./chunking.service.js";

export const processDocument = async (versionId: string) => {
  await prisma.documentVersion.update({
    where: { id: versionId },
    data: { status: "PROCESSING" },
  });

  try {
    const version = await prisma.documentVersion.findUnique({
      where: {
        id: versionId,
      },
    });

    if (!version) {
      throw new Error("DOCUMENT_VERSION_NOT_FOUND");
    }

    //DOWNLOAD THE DOCUMENT FROM SUPABASE USING THE STORAGE KEY
    const { data, error } = await supabase.storage
      .from("document")
      .download(version.storageKey);
    if (error || !data) {
      throw new Error(`PDF DOWNLOAD FAILED: ${error?.message}`);
    }

    const buffer = Buffer.from(await data.arrayBuffer());
    const pages = await extractPdfContent(buffer);
    const chunks = pages.flatMap((page) =>
      chunkPageText(page.text, page.pageNumber),
    );

    await prisma.documentChunk.createMany({
      data: chunks.map((chunk, index) => ({
        versionId,
        chunkIndex: index,
        content: chunk.content,
        pageNumber: chunk.pageNumber,
        charStart: chunk.charStart,
        charEnd: chunk.charEnd,
      })),
    });
  } catch (error) {
    await prisma.documentVersion.update({
      where: { id: versionId },
      data: { status: "FAILED" },
    });
    throw error;
  }
};
