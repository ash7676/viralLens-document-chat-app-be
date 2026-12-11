import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

export const extractPdfContent = async (buffer: Buffer) => {
  const pdf = await getDocument({
    data: new Uint8Array(buffer),
  }).promise;

  const pages: {
    pageNumber: number;
    text: string;
  }[] = [];

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
    const page = await pdf.getPage(pageNumber);
    const textContents = await page.getTextContent();
    const items = textContents.items.flatMap((item) => {
      if (!("str" in item) || !("transform" in item) || !item.str.trim()) {
        return [];
      }

      return [
        {
          text: item.str,
          x: item.transform[4],
          y: item.transform[5],
        },
      ];
    });

    //group into lines
    const lines: {
      y: number;
      items: typeof items;
    }[] = [];
    for (const item of items) {
      let line = lines.find((line) => Math.abs(line.y - item.y) < 3);

      if (!line) {
        line = { y: item.y, items: [] };
        lines.push(line);
      }

      line.items.push(item);
    }
    for (const line of lines) {
      line.items.sort((a, b) => a.x - b.x);
    }
    lines.sort((a, b) => b.y - a.y);

    //convert lines to readable form
    const text = lines
      .map((line) => line.items.map((item) => item.text).join(" "))
      .join("\n");

    pages.push({
      pageNumber,
      text,
    });
  }
  return pages;
};
