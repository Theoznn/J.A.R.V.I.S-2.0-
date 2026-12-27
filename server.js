require("dotenv").config();

const express = require("express");
const path = require("path");
const OpenAI = require("openai");

const app = express();
const PORT = process.env.PORT || 3000;
const MODEL = process.env.OPENAI_MODEL || "gpt-4.1-mini";

app.use(express.json({ limit: "10mb" }));
app.use(express.static(path.join(__dirname, "public")));

const apiKey = process.env.OPENAI_API_KEY;
const openai = apiKey ? new OpenAI({ apiKey }) : null;

// Memória temporária por sessão. Em produção, use armazenamento persistente
// e autenticação; este exemplo mantém apenas as últimas mensagens em RAM.
const sessions = new Map();
const MAX_MESSAGES = 16;

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    aiConfigured: Boolean(openai),
    model: MODEL
  });
});

app.post("/api/chat", async (req, res) => {
  try {
    if (!openai) {
      return res.status(503).json({
        error: "Servidor ainda sem chave da OpenAI. Configure OPENAI_API_KEY no ambiente do servidor."
      });
    }

    const message = typeof req.body.message === "string" ? req.body.message.trim() : "";
    const sessionId = typeof req.body.sessionId === "string" ? req.body.sessionId.slice(0, 100) : "default";

    if (!message) return res.status(400).json({ error: "Envie uma mensagem." });
    if (message.length > 12000) return res.status(413).json({ error: "Mensagem muito longa." });

    const history = sessions.get(sessionId) || [];
    const input = [
      ...history,
      { role: "user", content: message }
    ];

    const response = await openai.responses.create({
      model: MODEL,
      instructions:
        "Você é J.A.R.V.I.S., um assistente virtual educado, calmo, objetivo e prestativo. " +
        "Fale em português brasileiro, chame o usuário de senhor quando natural, sem exagerar. " +
        "Se não souber algo, admita. Não diga que pesquisou na internet se não fez pesquisa. " +
        "Explique assuntos complexos com clareza e adapte a resposta ao contexto da conversa.",
      input
    });

    const reply = response.output_text || "Não consegui gerar uma resposta desta vez.";

    const updated = [
      ...input,
      { role: "assistant", content: reply }
    ].slice(-MAX_MESSAGES);
    sessions.set(sessionId, updated);

    res.json({ reply, sessionId });
  } catch (error) {
    console.error("Erro em /api/chat:", error?.message || error);
    res.status(500).json({
      error: "Não consegui conversar com a IA agora. Verifique a configuração do servidor e tente novamente."
    });
  }
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`J.A.R.V.I.S. disponível na porta ${PORT}`);
});
