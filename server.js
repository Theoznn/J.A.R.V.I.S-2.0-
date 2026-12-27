import "dotenv/config";
import express from "express";
import multer from "multer";
import OpenAI from "openai";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith("image/")) cb(null, true);
    else cb(new Error("Por enquanto, envie apenas imagens."));
  }
});

app.use(express.json({ limit: "12mb" }));
app.use(express.static(path.join(__dirname, "public")));

const client = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

const systemInstructions = `
Você é J.A.R.V.I.S., um assistente pessoal de IA inspirado em um assistente
tecnológico sofisticado. Fale em português brasileiro, com educação, clareza,
calma e profissionalismo. Chame o usuário de "senhor" ocasionalmente, sem
exagerar. Seja inteligente, útil e natural. Explique seu raciocínio em resumo,
sem expor pensamentos internos privados. Não invente fatos, fontes ou ações.
Quando pesquisar na internet, use as fontes fornecidas pela ferramenta e cite
links de forma clara. Se não souber algo, admita. Nunca diga que executou uma
ação que não executou. Saudação inicial: "Olá, senhor. No que posso ajudar?"
`;

app.get("/api/status", (_req, res) => {
  res.json({ configured: Boolean(client), model: process.env.OPENAI_MODEL || "gpt-6.3-astra" });
});

app.post("/api/chat", upload.single("image"), async (req, res) => {
  try {
    if (!client) {
      return res.status(503).json({
        error: "A inteligência artificial ainda não foi conectada. Configure OPENAI_API_KEY no arquivo .env do servidor."
      });
    }

    const message = String(req.body.message || "").trim();
    if (!message && !req.file) return res.status(400).json({ error: "Digite uma mensagem ou envie uma imagem." });

    let history = [];
    try { history = JSON.parse(req.body.history || "[]"); } catch { history = []; }
    history = Array.isArray(history) ? history.slice(-12) : [];

    const userContent = [];
    if (message) userContent.push({ type: "input_text", text: message });
    if (req.file) {
      const base64 = req.file.buffer.toString("base64");
      userContent.push({
        type: "input_image",
        image_url: `data:${req.file.mimetype};base64,${base64}`
      });
    }

    const input = [
      ...history.map(item => ({
        role: item.role === "assistant" ? "assistant" : "user",
        content: [{ type: "input_text", text: String(item.content || "").slice(0, 6000) }]
      })),
      { role: "user", content: userContent }
    ];

    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-6.3-astra",
      instructions: systemInstructions,
      tools: [{ type: "web_search" }],
      input
    });

    const citations = [];
    for (const output of (response.output || [])) {
      if (output.type !== "message") continue;
      for (const part of (output.content || [])) {
        for (const annotation of (part.annotations || [])) {
          if (annotation.type === "url_citation" && annotation.url) {
            citations.push({ title: annotation.title || annotation.url, url: annotation.url });
          }
        }
      }
    }

    res.json({
      answer: response.output_text || "Não consegui gerar uma resposta desta vez.",
      citations: citations.filter((item, index, arr) => arr.findIndex(x => x.url === item.url) === index)
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Ocorreu um erro ao consultar o J.A.R.V.I.S. Verifique a conexão e tente novamente." });
  }
});

app.get("*", (_req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));

app.listen(process.env.PORT || 3000, () => {
  console.log(`J.A.R.V.I.S. disponível em http://localhost:${process.env.PORT || 3000}`);
});