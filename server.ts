import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Gemini initialization (lazy)
const getGemini = () => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        throw new Error("GEMINI_API_KEY is not defined");
    }
    return new GoogleGenAI({ apiKey });
};

// API: Transcribe audio file
app.post("/api/ai/transcribe", async (req, res) => {
    try {
        const { audioData, mimeType } = req.body;
        if (!audioData || !mimeType) {
            return res.status(400).json({ error: "Missing audio data or mime type" });
        }

        const ai = getGemini();

        const interaction = await ai.interactions.create({
            model: "gemini-3.5-flash",
            input: [
                {
                    type: "audio",
                    data: audioData,
                    mime_type: mimeType
                },
                {
                    type: "text",
                    text: "Transcrivez cet audio en texte. Ne donnez que la transcription brute, sans introduction ni conclusion. Si l'audio est vide ou inaudible, répondez '[Audio non transcriptible]'."
                }
            ]
        });

        let fullOutput = "";
        for (const step of interaction.steps) {
            if (step.type === 'model_output') {
                const textContent = step.content?.find(c => c.type === 'text');
                if (textContent && textContent.text) {
                    fullOutput += textContent.text;
                }
            }
        }

        res.json({ result: fullOutput.trim() });
    } catch (error: any) {
        console.error("Transcription Error:", error);
        res.status(500).json({ error: error.message });
    }
});

// API: Process transcription (Summarization, Synthesis, Translation)
app.post("/api/ai/process", async (req, res) => {
    try {
        const { text, action, targetLang } = req.body;
        const ai = getGemini();

        let prompt = "";
        if (action === "summarize") {
            prompt = `Summarize the following transcription text clearly and concisely. Format it with sections and bullet points where appropriate for high productivity:\n\n${text}`;
        } else if (action === "translate") {
            prompt = `Translate the following text to ${targetLang}. Preserve the professional tone and formatting:\n\n${text}`;
        } else if (action === "format") {
            prompt = `Clean up and format the following transcription text for better readability. Correct minor grammatical errors but keep the core meaning:\n\n${text}`;
        }

        const interaction = await ai.interactions.create({
            model: "gemini-3.5-flash",
            input: prompt,
        });

        let resultText = "";
        for (const step of interaction.steps) {
            if (step.type === 'model_output') {
                const textContent = step.content?.find(c => c.type === 'text');
                if (textContent && textContent.text) {
                    resultText += textContent.text;
                }
            }
        }

        res.json({ result: resultText });
    } catch (error: any) {
        console.error("AI Error:", error);
        res.status(500).json({ error: error.message });
    }
});

async function startServer() {
    // Vite middleware for development
    if (process.env.NODE_ENV !== "production") {
        const vite = await createViteServer({
            server: { middlewareMode: true },
            appType: "spa",
        });
        app.use(vite.middlewares);
    } else {
        const distPath = path.join(process.cwd(), "dist");
        app.use(express.static(distPath));
        app.get("*", (req, res) => {
            res.sendFile(path.join(distPath, "index.html"));
        });
    }

    app.listen(PORT, "0.0.0.0", () => {
        console.log(`Server running on http://localhost:${PORT}`);
    });
}

startServer();
