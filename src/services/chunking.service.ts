interface TextChunk {
  content: string;
  pageNumber: number;
  charStart: number;
  charEnd: number;
}

export const chunkPageText = (
  text: string,
  pageNumber: number,
  chunkSize = 3000,
  overlap = 500,
): TextChunk[] => {
  const chunks: TextChunk[] = [];

  let start = 0;

  while (start < text.length) {
    const end = Math.min(start + chunkSize, text.length);

    const content = text.slice(start, end);

    chunks.push({
      content,
      pageNumber,
      charStart: start,
      charEnd: end,
    });

    start += chunkSize - overlap;
  }

  return chunks;
};