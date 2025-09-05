import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import OpenAI from "openai";
import { createClient } from "@supabase/supabase-js";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json()); // allow JSON body
app.use(express.static(".")); // serve frontend

// OpenAI client
const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Supabase client
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// --- Generate quiz ---
app.get("/quiz", async (req, res) => {
  try {
    const topic = req.query.topic || "general knowledge";

    const completion = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `You are a quiz generator. 
          Always respond ONLY in valid JSON with this schema:
          {
            "questions": [
              {
                "question": "string",
                "options": ["string", "string", "string", "string"],
                "answerIndex": 0
              }
            ]
          }
          Rules:
          - Exactly 5 multiple-choice questions.
          - Each question must have 4 unique options.
          - answerIndex is the 0-based index of the correct option.
          - No explanations, no extra text.`
        },
        {
          role: "user",
          content: `Generate 5 quiz questions about the topic: "${topic}".`
        }
      ],
      max_tokens: 600,
      response_format: { type: "json_object" }
    });

    const quizText = completion.choices[0].message.content;
    const quiz = JSON.parse(quizText);

    res.json(quiz);
  } catch (err) {
    console.error("Error generating quiz:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// --- Save score ---
app.post("/save-score", async (req, res) => {
  try {
    const { playerName, score } = req.body;

    if (!playerName || typeof score !== "number") {
      return res.status(400).json({ error: "Invalid input" });
    }

    // Check if player already exists
    const { data: existing, error: fetchError } = await supabase
      .from("QuizScoreBoard")
      .select("*")
      .eq("name", playerName)
      .single();

    if (fetchError && fetchError.code !== "PGRST116") {
      throw fetchError;
    }

    let result;
    if (existing) {
      // Update max score if new score is higher
      const newMax = Math.max(existing.score, score);
      const { data, error } = await supabase
        .from("QuizScoreBoard")
        .update({ score: newMax })
        .eq("id", existing.id)
        .select()
        .single();

      if (error) throw error;
      result = data;
    } else {
      // Insert new player
      const { data, error } = await supabase
        .from("QuizScoreBoard")
        .insert([{ name: playerName, score: score }])
        .select()
        .single();

      if (error) throw error;
      result = data;
    }

    res.json(result);
  } catch (err) {
    console.error("Error saving score:", err.message);
    res.status(500).json({ error: err.message });
  }
});

const PORT = 3000;
app.listen(PORT, () => console.log(`🚀 Server running at http://localhost:${PORT}`));