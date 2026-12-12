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

export const generateEmbeddings = async (texts: string[]) => {
  const response = await fetch(VOYAGE_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${VOYAGE_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      input: texts,
      model: VOYAGE_MODEL,
      input_type: "document",
    }),
  });
  if (!response.ok) {
    const error = await response.text();
    throw new Error(`VOYAGE_API_ERROR: ${error}`);
  }

  const result = (await response.json()) as VoyageEmbeddingResponse;

  return result.data
    .sort((a, b) => a.index - b.index)
    .map((item) => item.embedding);
};
