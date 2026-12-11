
const mongoose = require("mongoose");
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL =
  process.env.GEMINI_MODEL || "gemini-2.5-flash-lite";
const MONGODB_URI = process.env.MONGODB_URI;
console.log("Gemini API key loaded:", Boolean(GEMINI_API_KEY));

// MongoDB connection helper
let mongoConnectionPromise = null;

async function connectDB() {
  if (!MONGODB_URI) {
    throw new Error("MONGODB_URI is missing.");
  }

  if (mongoose.connection.readyState === 1) {
    return;
  }

  if (!mongoConnectionPromise) {
    mongoConnectionPromise = mongoose.connect(MONGODB_URI)
      .then(() => {
        console.log("MongoDB Atlas connected successfully!");
      })
      .catch((error) => {
        mongoConnectionPromise = null;
        throw error;
      });
  }

  await mongoConnectionPromise;
}

// Test backend and database connection
app.get("/api/db-status", async (req, res) => {
  try {
    await connectDB();

    res.json({
      message: "MindSpace backend and database are working!",
      connected: true
    });
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);

    res.status(500).json({
      message: error.message,
      connected: false
    });
  }
});

// Generate mind map using Gemini AI
app.post("/api/generate", async (req, res) => {
  try {
    const { topic } = req.body;

    if (!topic || typeof topic !== "string" || !topic.trim()) {
      return res.status(400).json({
        error: "Please enter a topic."
      });
    }

    if (!GEMINI_API_KEY) {
      return res.status(500).json({
        error: "Gemini API key is missing. Check Vercel environment variables."
      });
    }

    const prompt = `
Create a simple educational mind map about: ${topic.trim()}

Return only valid JSON in this format:

{
  "title": "Topic name",
  "description": "Simple introduction in 2 sentences",
  "branches": [
    {
      "name": "Main branch",
      "description": "Easy explanation in one sentence",
      "subtopics": [
        {
          "name": "Subtopic",
          "description": "Easy explanation in one short sentence"
        }
      ]
    }
  ]
}

Rules:
- Create exactly 4 main branches.
- Create exactly 2 subtopics under each branch.
- Use simple English.
- Keep explanations short and clear.
- Include important educational points.
- Avoid unnecessary details.
- Return valid JSON only.
`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": GEMINI_API_KEY
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: prompt }]
            }
          ],
          generationConfig: {
            temperature: 0.3,
            responseMimeType: "application/json",
            maxOutputTokens: 1200
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Gemini API error:", data);
      throw new Error(
        data.error?.message || "Gemini API request failed."
      );
    }

    const generatedText =
      data.candidates?.[0]?.content?.parts
        ?.map((part) => part.text || "")
        .join("");

    if (!generatedText) {
      throw new Error("Gemini returned an empty response.");
    }

    const mindMap = JSON.parse(generatedText);

    res.json(mindMap);

  } catch (error) {
    console.error("AI generation error:", error.message);

    res.status(500).json({
      error: error.message || "Unable to generate mind map."
    });
  }
});

// Export Express app for Vercel
module.exports = app;

// Start local server only during local development
if (process.env.VERCEL !== "1") {
  app.listen(PORT, () => {
    console.log(`MindSpace backend running on port ${PORT}`);
  });
}
