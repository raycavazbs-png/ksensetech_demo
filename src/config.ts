import dotenv from "dotenv";
dotenv.config();

export const API_BASE =
  process.env.API_BASE || "https://assessment.ksensetech.com/api";
export const API_KEY = process.env.API_KEY || "";
export const PORT = Number(process.env.PORT || 3000);

if (!API_KEY) {
  console.warn("[WARN] No API_KEY set in environment (.env)");
}
