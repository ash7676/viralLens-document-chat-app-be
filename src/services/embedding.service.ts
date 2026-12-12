import "dotenv/config";

const VOYAGE_API_KEY = process.env.VOYAGE_API_KEY;

if (!VOYAGE_API_KEY) {
  throw new Error("VOYAGE_API_KEY is missing");
}

const VOYAGE_API_URL = "https://api.voyageai.com/v1/embeddings";
const VOYAGE_MODEL = "voyage-4-lite";

interface VoyageEmbeddingResponse {
  data: {
    embedding: number[];
    index: number;
  }[];
}
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
export const generateEmbeddings = async (
  texts: string[],
  inputType: "document" | "query" = "document",
) => {
  const batchSize = 6;
  const embeddings: number[][] = [];

  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize);
    console.log(
      `generating embeddings: ${i + 1}-${i + batch.length} of ${texts.length}`,
    );
    const response = await fetch(VOYAGE_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${VOYAGE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        input: batch,
        model: VOYAGE_MODEL,
        input_type: inputType,
      }),
      signal: AbortSignal.timeout(60_000),
    });
    if (!response.ok) {
      const error = await response.text();
      throw new Error(`VOYAGE_API_ERROR: ${error}`);
    }
    const result = (await response.json()) as VoyageEmbeddingResponse;
    const batchEmbeddings = result.data
      .sort((a, b) => a.index - b.index)
      .map((item) => item.embedding);
    embeddings.push(...batchEmbeddings);

    if (i + batchSize < texts.length) {
      await sleep(60_000);
    }
  }

  return embeddings;
};
