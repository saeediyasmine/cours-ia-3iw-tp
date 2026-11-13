// SERVICE LLM : appelle Ollama en local.
const OLLAMA_URL = "http://localhost:11434/api/chat";
const MODEL = "qwen2.5:3b";
// Appelle onToken(texte) à chaque morceau reçu, renvoie la réponse complète.
export async function askLLM(messages, onToken, signal) {
  const res = await fetch(OLLAMA_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: MODEL,
      messages,
      stream: true,
      options: { temperature: 0.2, num_ctx: 4096, num_predict: 800 },
    }),
    signal,
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`LLM : erreur ${res.status} ${detail}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let full = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop();
    for (const line of lines) {
      if (!line.trim()) continue;
      const chunk = JSON.parse(line);
      const token = chunk.message?.content ?? "";
      if (token) {
        full += token;
        onToken(token);
      }
    }
  }
  return full;
}