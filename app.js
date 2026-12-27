
const $ = (id) => document.getElementById(id);
const conversation = $("conversation");
const input = $("messageInput");
const toast = $("toast");
let toastTimer;

function notify(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
}
function addMessage(text, who = "user") {
  const item = document.createElement("div");
  item.className = `message ${who === "user" ? "user-message" : "assistant-message"}`;
  const mark = document.createElement("div");
  mark.className = "message-mark";
  mark.textContent = who === "user" ? "S" : "J";
  const content = document.createElement("div");
  content.className = "message-content";
  const author = document.createElement("span");
  author.className = "message-author";
  author.textContent = who === "user" ? "SENHOR" : "J.A.R.V.I.S.";
  const p = document.createElement("p");
  p.textContent = text;
  content.append(author, p);
  item.append(mark, content);
  conversation.append(item);
  item.scrollIntoView({behavior:"smooth", block:"nearest"});
}
async function sendMessage(text) {
  const message = text.trim();
  if (!message) return;
  addMessage(message, "user");
  input.value = "";
  try {
    // O endpoint /api/chat precisa ser implementado no servidor para conectar a IA.
    const response = await fetch("/api/chat", {
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({message})
    });
    if (!response.ok) throw new Error("Servidor indisponível");
    const data = await response.json();
    addMessage(data.reply || "Não recebi uma resposta do servidor.", "assistant");
  } catch {
    addMessage("A interface está pronta, senhor, mas a conexão com o servidor de IA ainda não foi configurada. Quando o backend estiver publicado, poderei responder às suas solicitações.", "assistant");
  }
}
$("chatForm").addEventListener("submit", (event) => {
  event.preventDefault();
  sendMessage(input.value);
});
$("newChat").addEventListener("click", () => {
  conversation.innerHTML = "";
  addMessage("Olá, senhor. No que posso ajudar?", "assistant");
  input.focus();
});
$("reactor").addEventListener("click", () => {
  const reactor = $("reactor");
  reactor.classList.toggle("listening");
  const active = reactor.classList.contains("listening");
  $("reactorStatus").textContent = active ? "MODO DE ESCUTA" : "AGUARDANDO COMANDO";
  if (!active) return;
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    notify("O reconhecimento de voz não está disponível neste navegador.");
    reactor.classList.remove("listening");
    $("reactorStatus").textContent = "AGUARDANDO COMANDO";
    return;
  }
  const recognition = new SpeechRecognition();
  recognition.lang = "pt-BR";
  recognition.interimResults = false;
  recognition.onresult = (event) => {
    const spoken = event.results[0][0].transcript;
    input.value = spoken;
    sendMessage(spoken);
  };
  recognition.onerror = () => notify("Não consegui captar a voz. Tente novamente.");
  recognition.onend = () => {
    reactor.classList.remove("listening");
    $("reactorStatus").textContent = "AGUARDANDO COMANDO";
  };
  recognition.start();
});
$("micBtn").addEventListener("click", () => $("reactor").click());
$("attachBtn").addEventListener("click", () => $("fileInput").click());
$("fileInput").addEventListener("change", (event) => {
  const file = event.target.files[0];
  if (file) notify(`Arquivo selecionado: ${file.name}. O envio será ativado com o servidor.`);
});
$("mobileMenu").addEventListener("click", () => $("sidebar").classList.toggle("open"));
document.querySelectorAll(".side-link").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".side-link").forEach((b) => b.classList.remove("active"));
    button.classList.add("active");
    const history = button.dataset.view === "history";
    $("assistantView").classList.toggle("hidden", history);
    $("historyView").classList.toggle("hidden", !history);
    $("pageName").textContent = history ? "Histórico" : "Assistente";
    $("sidebar").classList.remove("open");
  });
});
$("settingsBtn").addEventListener("click", () => notify("As configurações serão adicionadas na próxima etapa."));
