import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === "production";

interface TopicInput {
  id: string;
  title: string;
  difficulty: "Easy" | "Medium" | "Hard";
  completed: boolean;
}

interface SubjectInput {
  id: string;
  name: string;
  topics: TopicInput[];
}

interface ExamInput {
  id: string;
  subjectName: string;
  examDate: string;
  daysRemaining: number;
}

interface AvailabilityInput {
  hoursPerDay: number;
  preferredTime: string;
  dailyGoalTopics: number;
  dailyGoalHours: number;
}

interface GeneratePlanPayload {
  subjects: SubjectInput[];
  exams: ExamInput[];
  availability: AvailabilityInput;
  todayDate: string;
  planDays?: number;
}

const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    })
  : null;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, aiConfigured: Boolean(ai) });
  });

  app.post("/api/generate-plan", async (req, res) => {
    try {
      const body = req.body as GeneratePlanPayload;

      if (!body || !Array.isArray(body.subjects) || !body.availability || !body.todayDate) {
        res.status(400).json({ error: "Invalid study plan request payload.", fallbackRecommended: true });
        return;
      }

      if (!ai) {
        res.status(503).json({
          error: "Gemini API key is not configured.",
          fallbackRecommended: true,
        });
        return;
      }

      const planDays = Math.min(Math.max(Number(body.planDays) || 7, 3), 14);
      const pendingCount = body.subjects.reduce(
        (acc, s) => acc + s.topics.filter((t) => !t.completed).length,
        0
      );

      if (pendingCount === 0 && body.subjects.length === 0) {
        res.status(400).json({
          error: "Please add at least one subject before generating a study plan.",
          fallbackRecommended: false,
        });
        return;
      }

      const promptData = {
        todayDate: body.todayDate,
        planDays,
        availability: body.availability,
        exams: body.exams,
        subjects: body.subjects.map((s) => ({
          id: s.id,
          name: s.name,
          pendingTopics: s.topics.filter((t) => !t.completed).map((t) => ({
            id: t.id,
            title: t.title,
            difficulty: t.difficulty,
          })),
          completedTopics: s.topics.filter((t) => t.completed).map((t) => ({
            id: t.id,
            title: t.title,
            difficulty: t.difficulty,
          })),
        })),
      };

      const systemInstruction = `You are STUDORA, an expert academic strategist and study planner.
Your task is to generate a realistic, balanced ${planDays}-day study timetable starting from ${body.todayDate}.

Strict scheduling rules:
1. Respect the student's daily available study hours (${body.availability.hoursPerDay} hours/day) and preferred study time window (${body.availability.preferredTime}).
2. Prioritize PENDING topics that are HARD or belong to subjects with UPCOMING EXAMS (lowest daysRemaining first).
3. Include short BREAK sessions (10-15 minutes) between intensive study blocks to prevent burnout.
4. Include dedicated REVISION sessions, especially for subjects with exams within 5 days or reviewing completed/hard topics.
5. Do not exceed the daily available study hours for study + revision time (breaks are short 10-15m pauses).
6. Use realistic clock time ranges matching preferred study time:
   - Morning: start around 07:00 or 08:00
   - Afternoon: start around 13:00 or 14:00
   - Evening: start around 17:30 or 18:00
   - Night Owl: start around 20:00 or 20:30
7. For every Study session linked to a topic from the input, include the exact subjectId, subjectName, topicId, and topicTitle from the input. For Break sessions, set sessionType to "Break" and omit or leave topicId empty. For Revision sessions, set sessionType to "Revision".
8. Keep each study block realistic (45 to 90 minutes). Output valid JSON strictly matching the schema.`;

      const interaction = await ai.interactions.create({
        model: "gemini-4-hydrogen",
        input: `Generate a ${planDays}-day personalized study timetable for this student profile:\n${JSON.stringify(promptData, null, 2)}`,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: "low" },
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              strategySummary: {
                type: "string",
                description: "A concise 1-2 sentence explanation of how the timetable prioritizes exams and hard topics.",
              },
              days: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    date: { type: "string", description: "YYYY-MM-DD date string" },
                    dayLabel: { type: "string", description: "e.g., Day 1 · Today" },
                    focusTheme: { type: "string", description: "Short focus summary for the day" },
                    sessions: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          startTime: { type: "string", description: "HH:MM 24h format, e.g. 18:00" },
                          endTime: { type: "string", description: "HH:MM 24h format, e.g. 19:00" },
                          durationMinutes: { type: "integer" },
                          sessionType: {
                            type: "string",
                            enum: ["Study", "Revision", "Break"],
                          },
                          subjectId: { type: "string" },
                          subjectName: { type: "string" },
                          topicId: { type: "string" },
                          topicTitle: { type: "string" },
                          difficulty: {
                            type: "string",
                            enum: ["Easy", "Medium", "Hard", "Break"],
                          },
                          notes: { type: "string", description: "Short actionable study tip for this block" },
                        },
                        required: [
                          "startTime",
                          "endTime",
                          "durationMinutes",
                          "sessionType",
                          "subjectName",
                          "topicTitle",
                          "difficulty",
                        ],
                      },
                    },
                  },
                  required: ["date", "dayLabel", "focusTheme", "sessions"],
                },
              },
            },
            required: ["strategySummary", "days"],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({
          error: "Empty response from Gemini API.",
          fallbackRecommended: true,
        });
        return;
      }

      const parsed = JSON.parse(rawText);
      if (!parsed || !Array.isArray(parsed.days) || parsed.days.length === 0) {
        res.status(502).json({
          error: "Gemini API returned an unexpected timetable format.",
          fallbackRecommended: true,
        });
        return;
      }

      res.json({
        strategySummary: parsed.strategySummary || "Prioritized hard pending topics and upcoming exam deadlines.",
        days: parsed.days,
        source: "gemini",
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to generate study plan with Gemini.";
      console.error("[/api/generate-plan] error:", message);
      res.status(502).json({
        error: message,
        fallbackRecommended: true,
      });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`STUDORA server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
