
const express = require("express");

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.all("/", async (req, res) => {
  const sendText = (text) => {
    res.set("Content-Type", "text/plain; charset=utf-8");
    return res.status(200).send(text);
  };

  try {
    const data = { ...req.query, ...(req.body || {}) };

    // בדיקת הרשאה
    const token = process.env.YEMOT_TOKEN;

    if (!token || String(data.token || "") !== token) {
      return sendText("אין הרשאת גישה");
    }

    // קבלת השאלה המתומללת מימות המשיח
        console.log("Received fields:", Object.keys(data));
    const question = String(data.QUESTION || data.CCC || data.question || data.text || "").trim();

    if (!question) {
      return sendText("לא התקבלה שאלה");
    }

    // מפתחות Gemini
    const keys = (
      process.env.GEMINI_API_KEYS ||
      process.env.GEMINI_API_KEY ||
      ""
    )
      .split(/[,\n;]+/)
      .map(key => key.trim())
      .filter(Boolean);

    if (keys.length === 0) {
      console.error("Missing Gemini API key");
      return sendText("חסר מפתח API");
    }

    // בחירת מודל
    const model = (
      process.env.TEXT_MODEL || "gemini-2.5-flash"
    ).replace(/^models\//, "");

    const prompt =
      "ענה בעברית ברורה, בנימוס ובקיצור. " +
      "התייחס לשאלה הבאה: " + question;

    let answer = "";

    // ניסיון עם המפתחות לפי הסדר
    for (const key of keys) {
      const url =
        "https://generativelanguage.googleapis.com/v1beta/models/" +
        encodeURIComponent(model) +
        ":generateContent?key=" +
        encodeURIComponent(key);

      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          contents: [{
            parts: [{ text: prompt }]
          }],
          generationConfig: {
            maxOutputTokens: 350,
            temperature: 0.5
          }
        })
      });

      const result = await response.json();

      if (response.ok) {
        answer = result.candidates?.[0]?.content?.parts
          ?.map(part => part.text || "")
          .join("")
          .trim() || "";

        if (answer) break;
      } else {
        console.error("Gemini request failed:", result);
      }
    }

    if (!answer) {
      return sendText("לא הצלחתי לקבל תשובה כרגע. נסה שוב.");
    }

    return sendText(answer);

  } catch (error) {
    console.error("Server error:", error);
    return sendText("אירעה שגיאה. נסה שוב.");
  }
});

app.get("/health", (req, res) => {
  res.send("השרת פעיל");
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log("Server is running on port " + PORT);
});

