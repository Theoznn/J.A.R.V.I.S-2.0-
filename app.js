const $ = (id) => document.getElementById(id);
const form = $("chatForm"), input = $("messageInput"), messages = $("messages");
let history = [], selectedImage = null, recognition = null, isBusy = false;

function setStatus(online, text) {
  $("statusDot").style.background = online ? "#d1a94f" : "#b96b57";
  $("statusText").textContent = text;
  $("statusText").parentElement.classList.toggle("offline", !online);
}
async function checkStatus() {
  try {
    const r = await fetch("/api/status");
    const data = await r.json();
    setStatus(data.configured, data.configured ? "SISTEMA CONECTADO" : "API NÃO CONFIGURADA");
  } catch { setStatus(false, "SERVIDOR INDISPONÍVEL"); }
}
function addMessage(role, content, citations=[]) {
  const el = document.createElement("div");
  el.className = `message ${role}`;
  const who = document.createElement("span"); who.className = "who";
  who.textContent = role === "user" ? "SENHOR" : "J.A.R.V.I.S.";
  const body = document.createElement("div"); body.textContent = content;
  el.append(who, body);
  if (citations.length) {
    const links = document.createElement("div"); links.style.marginTop = "10px";
    links.textContent = "Fontes: ";
    citations.forEach((c, i) => {
      if (i) links.append(" · ");
      const a = document.createElement("a"); a.href = c.url; a.target = "_blank"; a.rel = "noopener noreferrer";
      a.textContent = c.title || c.url; links.append(a);
    });
    el.append(links);
  }
  messages.append(el); messages.scrollTop = messages.scrollHeight;
}
function speak(text) {
  if (!("speechSynthesis" in window) || !$("autoSpeak").checked) return;
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "pt-BR";
  utterance.rate = Number($("speechRate").value || .95);
  const voices = speechSynthesis.getVoices();
  const chosen = $("voiceSelect").value;
  utterance.voice = voices.find(v => v.name === chosen) || voices.find(v => v.lang.toLowerCase().startsWith("pt-br")) || voices.find(v => v.lang.toLowerCase().startsWith("pt")) || null;
  speechSynthesis.speak(utterance);
}
function enterChat() {
  $("hero").classList.add("hidden"); $("chatArea").classList.remove("hidden");
  input.focus();
}
async function sendMessage(text) {
  if (isBusy) return;
  const message = (text ?? input.value).trim();
  if (!message && !selectedImage) return;
  enterChat();
  addMessage("user", message || "Analise esta imagem.");
  const imageForRequest = selectedImage;
  input.value = ""; input.style.height = "auto";
  selectedImage = null; $("imageInput").value = ""; $("attachmentPreview").classList.add("hidden");
  isBusy = true; $("sendBtn").disabled = true;
  const typing = document.createElement("div"); typing.className = "typing"; typing.textContent = "J.A.R.V.I.S. está processando…"; messages.append(typing);
  try {
    const body = new FormData();
    body.append("message", message);
    body.append("history", JSON.stringify(history));
    if (imageForRequest) body.append("image", imageForRequest);
    const response = await fetch("/api/chat", { method: "POST", body });
    const data = await response.json();
    typing.remove();
    if (!response.ok) throw new Error(data.error || "Falha ao consultar o assistente.");
    addMessage("assistant", data.answer, data.citations || []);
    history.push({ role: "user", content: message || "[imagem enviada]" }, { role: "assistant", content: data.answer });
    history = history.slice(-12);
    speak(data.answer);
  } catch (err) {
    typing.remove(); addMessage("assistant", `Não consegui concluir a solicitação. ${err.message}`);
  } finally { isBusy = false; $("sendBtn").disabled = false; input.focus(); }
}
form.addEventListener("submit", e => { e.preventDefault(); sendMessage(); });
input.addEventListener("input", () => { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 130) + "px"; });
input.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } });
$("newChat").addEventListener("click", () => {
  history = []; messages.innerHTML = ""; $("chatArea").classList.add("hidden"); $("hero").classList.remove("hidden"); speechSynthesis?.cancel();
});
$("greetBtn").addEventListener("click", () => {
  enterChat();
  const greeting = "Olá, senhor. No que posso ajudar?";
  addMessage("assistant", greeting); speak(greeting);
});
$("imageInput").addEventListener("change", e => {
  selectedImage = e.target.files?.[0] || null;
  const preview = $("attachmentPreview");
  if (selectedImage) { preview.textContent = `Imagem selecionada: ${selectedImage.name}`; const remove = document.createElement("button"); remove.textContent = "Remover"; remove.onclick = () => { selectedImage = null; $("imageInput").value = ""; preview.classList.add("hidden"); }; preview.append(remove); preview.classList.remove("hidden"); }
});
$("micBtn").addEventListener("click", () => {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) { addMessage("assistant", "O reconhecimento de voz não está disponível neste navegador. Tente usar o Chrome atualizado."); return; }
  if (recognition) { recognition.stop(); recognition = null; $("micBtn").classList.remove("listening"); return; }
  recognition = new SpeechRecognition(); recognition.lang = "pt-BR"; recognition.interimResults = false;
  recognition.onstart = () => $("micBtn").classList.add("listening");
  recognition.onresult = e => { input.value = e.results[0][0].transcript; sendMessage(); };
  recognition.onerror = () => addMessage("assistant", "Não consegui reconhecer sua voz. Verifique a permissão do microfone.");
  recognition.onend = () => { $("micBtn").classList.remove("listening"); recognition = null; };
  recognition.start();
});
$("settingsBtn").addEventListener("click", () => $("settingsDialog").showModal());
function loadVoices() {
  const select = $("voiceSelect"); const current = select.value;
  select.innerHTML = '<option value="">Automática (português)</option>';
  speechSynthesis.getVoices().filter(v => v.lang.toLowerCase().startsWith("pt")).forEach(v => {
    const option = document.createElement("option"); option.value = v.name; option.textContent = `${v.name} — ${v.lang}`; select.append(option);
  });
  select.value = current;
}
if ("speechSynthesis" in window) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
checkStatus();
