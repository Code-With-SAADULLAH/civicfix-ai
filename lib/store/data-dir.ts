import "server-only";
import { tmpdir } from "node:os";
import { join } from "node:path";

/** Vercel's file system is read-only apart from the temp folder, so a hosted demo is temporary. */
export function dataDir() {
  if (process.env.DEMO_DATA_DIR) return process.env.DEMO_DATA_DIR;
  if (process.env.VERCEL) return join(tmpdir(), "civicfix");
  return join(/*turbopackIgnore: true*/ process.cwd(), ".data");
}
