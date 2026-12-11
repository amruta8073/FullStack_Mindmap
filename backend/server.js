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

// Test backend connection
app.get("/api/db-status", (req, res) => {
  console.log("Database status route accessed!");

  res.json({
    message: "MindSpace database status route is working!",
    connected: mongoose.connection.readyState === 1
  });
});

// Generate mind map using Gemini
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
        error: "Gemini API key is missing. Check your backend .env file."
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

if (!MONGODB_URI) {
  console.error("MONGODB_URI is missing. Check your .env file.");
  process.exit(1);
}

mongoose.connect(MONGODB_URI)
  .then(() => {
    console.log("MongoDB Atlas connected successfully!");

    app.listen(PORT, () => {
      console.log(`MindSpace Gemini Backend running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  });
