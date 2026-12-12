import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  throw new Error("GEMINI API KEY IS NOT CONFIGURED");
}
export const gemini = new GoogleGenAI({ apiKey });
