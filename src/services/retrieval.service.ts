import { prisma } from "../lib/prisma.js";

interface RetrievedChunks {
  id: string;
  content: string;
  pageNumber: number;
  versionId: string;
  documentId: string;
  documentTitle: string;
  distance: number;
}
export const retrieveRelevantChunks = async (
  userId: string,
  documentId: string,
  queryEmbedding: number[],
): Promise<RetrievedChunks[]> => {
  //vector similarity with the embedded chunks in postgres using pgvector
  //on success, receive the similar chunks,
  //feed the received chunks to llm and get a proper answer
  const chunks:RetrievedChunks[] = await prisma.$queryRaw`
        SELECT
            dc.id,
            dc.content,
            dc."pageNumber",
            dc."versionId",
            d.id AS "documentId",
            d.title AS "documentTitle",
            dc.embedding <=> ${JSON.stringify(queryEmbedding)}::vector AS distance
        FROM "DocumentChunk" dc
        JOIN "DocumentVersion" dv
            ON dv.id=dc."versionId"
        JOIN "Document" d
            ON d.id=dv."documentId"
        WHERE
            d."userId" =${userId}
            AND d.id =${documentId}
            AND dv."isCurrent"=true
            AND dv."status"='READY'
            AND dc.embedding IS NOT NULL
        ORDER BY distance ASC
        LIMIT 5
    `;
  return chunks;
};
