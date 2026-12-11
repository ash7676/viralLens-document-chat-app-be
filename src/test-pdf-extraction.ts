import "dotenv/config";
import supabase from "./lib/supabase.js";
import { extractPdfContent } from "./services/pdf-extraction.service.js";

const testPdfExtraction = async () => {
  const { data, error } = await supabase.storage
    .from("documents")
    .download(
      "cmxj5n84n0000j9v01ds3o4y6/efef279e-5d1a-4bff-a714-2b77e8919650.pdf",
    );

  if (error || !data) {
    throw new Error(`PDF download failed: ${error?.message}`);
  }

  const buffer = Buffer.from(await data.arrayBuffer());

  const pages = await extractPdfContent(buffer);

  console.log("Total pages:", pages.length);

  for (const page of pages) {
    console.log(`\n--- Page ${page.pageNumber} ---\n`);
    console.log(page.text);
  }
};

testPdfExtraction().catch(console.error);