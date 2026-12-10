
const express = require("express");

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/", async (req, res) => {
  try {
    // בדיקת סיסמת הגישה
    const token = process.env.YEMOT_TOKEN;
    if (!token || req.query.token !== token) {
      return res.send("אין הרשאת גישה");
    }

    const question = String(
      req.query.QUESTION || req.query.question || ""
    ).trim();

    if (!question) {
      return res.send("לא התקבלה שאלה");
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.send("חסר מפתח API");
    }

    const url =
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent";

    const response = await fetch(url + "?key=" + encodeURIComponent(apiKey), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: "ענה בעברית ברורה, בנימוס ובקיצור. השאלה: " + question
          }]
        }],
        generationConfig: {
          maxOutputTokens: 350
        }
      })
    });

    const result = await response.json();

    if (!response.ok) {
      console.error(result);
      return res.send("אירעה תקלה בקבלת התשובה");
    }

    const answer = result.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("");

    res.type("text/plain").send(
      answer || "לא הצלחתי ליצור תשובה"
    );

  } catch (error) {
    console.error(error);
    res.send("אירעה שגיאה. נסה שוב");
  }
});

app.get("/health", (req, res) => {
  res.send("השרת פעיל");
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log("Server is running");
});
