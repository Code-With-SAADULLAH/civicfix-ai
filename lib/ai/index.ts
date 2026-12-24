import "server-only";
import { hasClaude } from "../config";
import type { Analysis, Category } from "../domain";
import type { ImageType } from "../store/types";
import { analyzeWithRules } from "./rules";

/** `degraded` is true when Claude is configured but failed, so the interface can say so. */
export async function analyzeComplaint(
  description: string,
  image: { bytes: Buffer; type: ImageType } | null,
  categories: Category[],
): Promise<{ analysis: Analysis; degraded: boolean }> {
  if (hasClaude) {
    try {
      const { analyzeWithClaude } = await import("./claude");
      return { analysis: await analyzeWithClaude(description, image, categories), degraded: false };
    } catch (error) {
      console.error("AI analysis failed; using built-in rules.", error instanceof Error ? error.message : error);
      return { analysis: analyzeWithRules(description, categories), degraded: true };
    }
  }
  return { analysis: analyzeWithRules(description, categories), degraded: false };
}
