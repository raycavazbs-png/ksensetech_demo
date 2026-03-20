import express from "express";
import { PORT } from "./config";
import { logger } from "./logger";
import { buildAlertLists, submitAlertLists } from "./assessment";

const app = express();
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "demomed-ts-assessment" });
});

app.get("/assessments/preview", async (_req, res) => {
  try {
    const { meta, alert_lists } = await buildAlertLists();
    res.json({ meta, ...alert_lists });
  } catch (err) {
    logger.error({ err: String(err) }, "Preview failed");
    res
      .status(500)
      .json({ error: "Failed to build alert lists", detail: String(err) });
  }
});

app.post("/assessments/submit", async (_req, res) => {
  try {
    const { alert_lists } = await buildAlertLists();
    const submission = await submitAlertLists(alert_lists);
    res.json({ submitted: true, alert_lists, api_response: submission });
  } catch (err) {
    logger.error({ err: String(err) }, "Submit failed");
    res.status(500).json({
      submitted: false,
      error: "Failed to submit assessment",
      detail: String(err),
    });
  }
});

app.listen(PORT, () => {
  logger.info(`Server listening on http://localhost:${PORT}`);
});
