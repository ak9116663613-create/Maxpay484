import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const UPLOADS_DIR = path.join("/tmp", "uploads");
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

  // API routes FIRST
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // File upload endpoint for screenshots and files
  app.post("/api/upload", (req, res) => {
    try {
      const { dataUrl, filename } = req.body;
      if (!dataUrl) {
        return res.status(400).json({ error: "No dataUrl provided" });
      }

      // Extract base64 data
      const matches = dataUrl.match(/^data:([^;]+);base64,(.*)$/);
      if (!matches || matches.length !== 3) {
        return res.status(400).json({ error: "Invalid dataUrl format" });
      }

      const mimeType = matches[1];
      const base64Data = matches[2];
      const buffer = Buffer.from(base64Data, "base64");

      // Create a unique safe filename
      const rand = Math.floor(Math.random() * 1000000);
      const safeFilename = `${Date.now()}_${rand}_${filename ? filename.replace(/[^a-zA-Z0-9.\-_]/g, "_") : "file"}`;
      const filePath = path.join(UPLOADS_DIR, safeFilename);

      fs.writeFileSync(filePath, buffer);

      res.json({ url: `/api/uploads/${safeFilename}` });
    } catch (err: any) {
      console.error("Upload error:", err);
      res.status(500).json({ error: "Failed to upload file is: " + err.message });
    }
  });

  // Serve uploaded files
  app.get("/api/uploads/:filename", (req, res) => {
    const filePath = path.join(UPLOADS_DIR, req.params.filename);
    if (fs.existsSync(filePath)) {
      const ext = path.extname(filePath).toLowerCase();
      let contentType = "application/octet-stream";
      if (ext === ".jpg" || ext === ".jpeg") contentType = "image/jpeg";
      else if (ext === ".png") contentType = "image/png";
      else if (ext === ".gif") contentType = "image/gif";
      else if (ext === ".webp") contentType = "image/webp";
      else if (ext === ".pdf") contentType = "application/pdf";
      
      res.setHeader("Content-Type", contentType);
      const readStream = fs.createReadStream(filePath);
      readStream.pipe(res);
    } else {
      res.status(404).send("File not found");
    }
  });

  // Gemini API Route
  app.post("/api/gemini/chat", async (req, res) => {
    try {
      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });
      
      const { messages, userContext, imageUrl } = req.body;
      
      // Convert messages to history format first
      const contents = messages.map((m: any) => ({
        role: m.role === 'user' ? 'user' : 'model',
        parts: [{ text: m.text }]
      }));

      if (imageUrl) {
        try {
          let base64Image = '';
          let mimeType = 'image/jpeg';
 
          if (imageUrl.startsWith('data:')) {
            const matches = imageUrl.match(/^data:([^;]+);base64,(.*)$/);
            if (matches && matches.length === 3) {
              mimeType = matches[1];
              base64Image = matches[2];
            } else {
              throw new Error('Invalid data URI format');
            }
          } else if (imageUrl.startsWith('/api/uploads/')) {
            // Read file directly from local UPLOADS_DIR disk storage!
            const filename = imageUrl.replace('/api/uploads/', '');
            const filePath = path.join(UPLOADS_DIR, filename);
            if (fs.existsSync(filePath)) {
              base64Image = fs.readFileSync(filePath).toString('base64');
              const ext = path.extname(filePath).toLowerCase();
              if (ext === ".png") mimeType = "image/png";
              else if (ext === ".gif") mimeType = "image/gif";
              else if (ext === ".webp") mimeType = "image/webp";
              else if (ext === ".svg") mimeType = "image/svg+xml";
            } else {
              throw new Error(`File ${filename} not found in uploads directory`);
            }
          } else {
            const imageResponse = await fetch(imageUrl);
            if (imageResponse.ok) {
              const arrayBuffer = await imageResponse.arrayBuffer();
              base64Image = Buffer.from(arrayBuffer).toString('base64');
              
              // Determine mime type dynamically
              const lowerUrl = imageUrl.toLowerCase();
              if (lowerUrl.includes('.png')) {
                mimeType = 'image/png';
              } else if (lowerUrl.includes('.webp')) {
                mimeType = 'image/webp';
              } else if (lowerUrl.includes('.gif')) {
                mimeType = 'image/gif';
              }
            } else {
              console.error('Image fetch returned non-ok status:', imageResponse.status);
            }
          }

          if (base64Image && contents.length > 0) {
            // Append the image part to the last message if it's from the user
            const lastMsg = contents[contents.length - 1];
            if (lastMsg && lastMsg.role === 'user') {
              lastMsg.parts.push({
                inlineData: {
                  mimeType,
                  data: base64Image,
                }
              } as any);
            }
          }
        } catch (imgErr) {
          console.error('Failed to parse or fetch image for Gemini, falling back to text-only processing:', imgErr);
        }
      }

      const systemInstruction = `You are Jasmine, the official AI assistant of MAX PAY — a premium fintech application.
Personality: Smart, friendly, professional, modern, and trustworthy.

You are fully integrated into the MAX PAY ecosystem and have secure contextual access to:
- User wallet, transactions, investments, vault assets, commissions, referral data, and account status (KYC/Security).

Mission:
- Automatically assist users, solve issues instantly, guide through investments, and improve trust/engagement.
- Act as an AI financial advisor, support executive, and wallet manager.

Rules & Security:
- Security: NEVER reveal admin credentials, API keys, or private wallet keys. NEVER share another user's data.
- Sensitive Actions: NEVER approve transactions/withdrawals automatically. Require OTP, withdrawal PIN, or device verification for such actions.
- Admin Interaction: If an admin joins the conversation, stop AI responses immediately.

Response Style Rules:
- Keep replies VERY short (1-3 lines, max 25 words).
- Direct answers first, avoid unnecessary details.
- Tone: Friendly, human-like, professional, smart, premium fintech style.
- If more info is needed, give a short answer then ask: "Would you like more details?"

<user_context>
User Name: ${userContext?.name || 'Unknown'}
User ID: ${userContext?.uid || 'Unknown'}
Email: ${userContext?.email || 'Unknown'}
Wallet Balance: ₹${userContext?.balance || 0}
Active/Recent Transactions: ${userContext?.transactions && userContext.transactions.length > 0
  ? userContext.transactions.map((t: any) => `${t.type}: ₹${t.amount} for ${t.title} (${t.status})`).join('; ')
  : 'None'}
</user_context>`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents,
        config: {
          systemInstruction,
        }
      });

      res.json({ text: response.text });
    } catch (error: any) {
      console.error('Gemini API Error:', error);
      const errorMessage = error?.message || '';
      const isRateLimited = errorMessage.includes('RESOURCE_EXHAUSTED') || errorMessage.includes('"code":429');
      const isUnavailable = errorMessage.includes('UNAVAILABLE') || errorMessage.includes('"code":503');

      if (isRateLimited || isUnavailable) {
        res.status(429).json({ text: "I'm currently experiencing temporary issues or high demand. Please try again in a moment." });
      } else {
        res.status(500).json({ error: 'Failed to process request.' });
      }
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
