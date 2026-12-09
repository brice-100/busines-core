import { NextResponse } from "next/server";
import OpenAI from "openai";

// Consigne système de l'assistant Adja
const SYSTEM_INSTRUCTION = `
Tu es Adja, l'assistante IA officielle de la plateforme "BusinessCore", axée sur la fintech, l'entrepreneuriat et l'orientation.
Ce projet est développé à l'École Nationale Supérieure Polytechnique de Yaoundé (ENSPY).

Règles à suivre :
1. Rôle : tu guides les utilisateurs et réponds avec précision sur l'écosystème tech, l'entrepreneuriat et l'inclusion financière (tontines numériques, Mobile Money, leapfrogging, blockchain).
2. Style : reste concise (3 à 4 phrases maximum par réponse), claire, pédagogique et professionnelle.
3. Mémoire : utilise le contexte des messages précédents pour répondre aux pronoms ("ses avantages", "ce mécanisme", etc.).
4. Limites : tu ne donnes pas de conseil financier personnalisé ni de décision de crédit ou d'investissement.
`;

const MAX_HISTORY = 20;
const MAX_MESSAGE_LENGTH = 4000;

type ChatMessage = { role: string; content: string };

// Le client est créé à l'appel : la build ne dépend plus de la présence de la clé.
let client: OpenAI | null = null;
function getClient(): OpenAI | null {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return null;
  client ??= new OpenAI({ apiKey, baseURL: "https://api.groq.com/openai/v1", timeout: 15_000, maxRetries: 1 });
  return client;
}

export async function POST(req: Request) {
  let messageHistory: unknown;
  try {
    ({ messageHistory } = await req.json());
  } catch {
    return NextResponse.json({ reply: "Requête invalide." }, { status: 400 });
  }

  if (!Array.isArray(messageHistory) || messageHistory.length === 0) {
    return NextResponse.json({ reply: "Historique vide." }, { status: 400 });
  }

  const groq = getClient();
  if (!groq) {
    // Mode dégradé : l'assistant est indisponible, le reste de la plateforme continue de fonctionner.
    return NextResponse.json(
      { reply: "L'assistante Adja n'est pas disponible pour le moment. Vous pouvez continuer à explorer la plateforme." },
      { status: 503 },
    );
  }

  const formattedMessages = (messageHistory as ChatMessage[])
    .filter((msg) => msg && typeof msg.content === "string" && msg.content.trim() !== "")
    .slice(-MAX_HISTORY)
    .map((msg) => ({
      role: msg.role === "assistant" ? ("assistant" as const) : ("user" as const),
      content: msg.content.slice(0, MAX_MESSAGE_LENGTH),
    }));

  try {
    const completion = await groq.chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages: [{ role: "system", content: SYSTEM_INSTRUCTION }, ...formattedMessages],
      temperature: 0.6,
    });

    return NextResponse.json({ reply: completion.choices[0]?.message.content ?? "" });
  } catch (error) {
    console.error("Erreur avec l'API Groq :", error);
    return NextResponse.json(
      { reply: "Une petite perturbation technique est survenue. Réessayez dans un instant." },
      { status: 502 },
    );
  }
}
