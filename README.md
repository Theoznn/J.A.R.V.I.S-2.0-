# J.A.R.V.I.S. AI 2.0

Projeto inicial de assistente virtual com interface preta/dourada, chat, pesquisa web pela ferramenta `web_search` da OpenAI Responses API, entrada de imagens e voz do navegador.

## Requisitos
- Node.js 20 ou superior
- Uma chave de API da OpenAI com acesso ao modelo configurado e à ferramenta de pesquisa web

## Instalação
1. Extraia o ZIP.
2. Abra a pasta no terminal.
3. Execute `npm install`.
4. Copie `.env.example` para `.env`.
5. Coloque sua chave no campo `OPENAI_API_KEY` do `.env`.
6. Se necessário, ajuste `OPENAI_MODEL` para um modelo disponível na sua conta.
7. Execute `npm start`.
8. Acesse `http://localhost:3000`.

## Voz
A saudação é reproduzida quando você clica em **INICIAR ASSISTENTE**, pois navegadores normalmente exigem uma interação do usuário antes de tocar áudio. A fala usa as vozes instaladas no navegador/dispositivo. O reconhecimento de voz depende do suporte do navegador e da permissão do microfone.

A voz original de um dublador não está incluída; selecione uma voz licenciada disponível no aparelho.

## Pesquisa e citações
O backend usa a ferramenta hospedada `web_search` da Responses API. Quando a resposta trouxer citações, o site mostra os links abaixo da resposta.

## Segurança
- Nunca coloque a chave da API no HTML ou JavaScript do navegador.
- Mantenha `.env` privado e não o envie para repositórios públicos.
- Antes de publicar, configure HTTPS, limites de uso, autenticação e proteção contra abuso.
- A API pode gerar custos conforme o uso. Consulte os preços e limites da sua conta antes de habilitar acesso público.

## Limitações desta versão
- Histórico fica na memória da página e é perdido ao recarregar.
- Upload de imagem está habilitado; documentos ainda não foram implementados.
- Não há wake word permanente ("Jarvis") nem execução de comandos no aparelho.
- A voz depende do dispositivo e navegador.
