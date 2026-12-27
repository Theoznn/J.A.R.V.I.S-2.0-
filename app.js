const $ = id => document.getElementById(id);
const conversation = $("conversation");
const input = $("messageInput");
const toast = $("toast");
const sessionId = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random());
let voiceEnabled = true, toastTimer, recognition;

function notify(message) {
  toast.textContent = message; toast.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove("show"), 3200);
}
function choosePortugueseVoice() {
  if (!("speechSynthesis" in window)) return null;
  const voices = speechSynthesis.getVoices();
  const pt = voices.filter(v => /^pt(-|_)/i.test(v.lang));
  return pt.find(v => /pt-BR/i.test(v.lang) && /male|mascul|daniel|antonio|ricardo/i.test(v.name))
    || pt.find(v => /pt-BR/i.test(v.lang)) || pt[0] || null;
}
function speak(text) {
  if (!voiceEnabled || !("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "pt-BR"; utterance.rate = 0.94; utterance.pitch = 0.88; utterance.volume = 1;
  const voice = choosePortugueseVoice(); if (voice) utterance.voice = voice;
  $("reactor").classList.add("speaking"); $("reactorStatus").textContent = "J.A.R.V.I.S. FALANDO";
  utterance.onend = utterance.onerror = () => {
    $("reactor").classList.remove("speaking");
    if (!$("reactor").classList.contains("listening")) $("reactorStatus").textContent = "AGUARDANDO COMANDO";
  };
  speechSynthesis.speak(utterance);
}
function addMessage(text, who="user", shouldSpeak=false) {
  const item=document.createElement("div"); item.className=`message ${who==="user"?"user-message":"assistant-message"}`;
  const mark=document.createElement("div"); mark.className="message-mark"; mark.textContent=who==="user"?"S":"J";
  const content=document.createElement("div"); content.className="message-content";
  const author=document.createElement("span"); author.className="message-author"; author.textContent=who==="user"?"SENHOR":"J.A.R.V.I.S.";
  const p=document.createElement("p"); p.textContent=text; content.append(author,p); item.append(mark,content); conversation.append(item);
  item.scrollIntoView({behavior:"smooth",block:"nearest"}); if(who==="assistant"&&shouldSpeak) speak(text);
}
async function checkServer() {
  try {
    const r=await fetch("/api/health"); const d=await r.json();
    $("connectionText").textContent=d.aiConfigured?"IA conectada":"Servidor sem chave";
    $("connectionSub").textContent=d.aiConfigured?`Modelo ${d.model}`:"Configure a chave da API";
  } catch {
    $("connectionText").textContent="Servidor não conectado";
    $("connectionSub").textContent="Publique o backend";
  }
}
async function sendMessage(text) {
  const message=text.trim(); if(!message)return;
  addMessage(message,"user"); input.value="";
  const waiting=document.createElement("div"); waiting.className="message assistant-message"; waiting.id="waiting";
  waiting.innerHTML='<div class="message-mark">J</div><div class="message-content"><span class="message-author">J.A.R.V.I.S.</span><p>Processando sua solicitação...</p></div>';
  conversation.append(waiting); $("reactorStatus").textContent="PROCESSANDO";
  try {
    const response=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message,sessionId})});
    const data=await response.json(); waiting.remove();
    if(!response.ok) throw new Error(data.error||"Falha ao consultar a IA");
    addMessage(data.reply||"Não recebi uma resposta.", "assistant", true);
  } catch(error) {
    waiting.remove();
    addMessage(error.message||"Não consegui conectar ao servidor. Verifique se o backend está publicado.", "assistant", true);
    notify("Não foi possível consultar a IA.");
  } finally { $("reactorStatus").textContent="AGUARDANDO COMANDO"; }
}
$("chatForm").addEventListener("submit",e=>{e.preventDefault();sendMessage(input.value);});
$("newChat").addEventListener("click",()=>{conversation.innerHTML="";addMessage("Olá, senhor. No que posso ajudar?","assistant",true);input.focus();});
$("voiceToggle").addEventListener("click",()=>{
  voiceEnabled=!voiceEnabled;$("voiceToggle").classList.toggle("off",!voiceEnabled);
  $("voiceToggle").textContent=voiceEnabled?"♫ VOZ ON":"♫ VOZ OFF";
  if(!voiceEnabled&&"speechSynthesis"in window)speechSynthesis.cancel();
  else notify("Voz ativada.");
});
function startListening(){
  const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SpeechRecognition){notify("Reconhecimento de voz não disponível neste navegador.");return;}
  if(recognition){try{recognition.stop();}catch{}}
  recognition=new SpeechRecognition();recognition.lang="pt-BR";recognition.interimResults=false;
  $("reactor").classList.add("listening");$("reactorStatus").textContent="MODO DE ESCUTA";
  recognition.onresult=e=>{const spoken=e.results[0][0].transcript;input.value=spoken;sendMessage(spoken);};
  recognition.onerror=()=>notify("Não consegui captar a voz. Tente novamente.");
  recognition.onend=()=>{$("reactor").classList.remove("listening");$("reactorStatus").textContent="AGUARDANDO COMANDO";};
  recognition.start();
}
$("reactor").addEventListener("click",startListening);$("micBtn").addEventListener("click",startListening);
$("attachBtn").addEventListener("click",()=>notify("O envio e a análise de arquivos serão adicionados numa próxima etapa."));
$("fileInput").addEventListener("change",e=>{if(e.target.files[0])notify("Anexos ainda não estão conectados ao servidor.");});
$("mobileMenu").addEventListener("click",()=>$("sidebar").classList.toggle("open"));
document.querySelectorAll(".side-link").forEach(button=>button.addEventListener("click",()=>{
 document.querySelectorAll(".side-link").forEach(b=>b.classList.remove("active"));button.classList.add("active");
 const history=button.dataset.view==="history";$("assistantView").classList.toggle("hidden",history);$("historyView").classList.toggle("hidden",!history);
 $("pageName").textContent=history?"Histórico":"Assistente";$("sidebar").classList.remove("open");
}));
$("settingsBtn").addEventListener("click",()=>notify("A voz usa as vozes disponíveis no Android. O servidor protege a chave da OpenAI."));
let greeted=false;function greet(){if(greeted)return;greeted=true;speak("Olá, senhor. No que posso ajudar?");}
document.addEventListener("pointerdown",greet,{once:true});document.addEventListener("keydown",greet,{once:true});
if("speechSynthesis"in window)speechSynthesis.onvoiceschanged=()=>{};
checkServer();

