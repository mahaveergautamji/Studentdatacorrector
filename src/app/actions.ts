
"use server";

import { getNameCorrectionSuggestions } from "@/ai/flows/name-correction-suggestions";

export async function getCorrectionSuggestion(name: string) {
  try {
    if (!name || typeof name !== "string" || name.trim() === "") {
      return { correctedName: name, reason: "Invalid name provided", confidence: 0 };
    }
    const result = await getNameCorrectionSuggestions({ name });
    return result;
  } catch (error) {
    console.error("Error getting name correction suggestion:", error);
    return {
      correctedName: name,
      reason: "Error processing name",
      confidence: 0,
    };
  }
}
