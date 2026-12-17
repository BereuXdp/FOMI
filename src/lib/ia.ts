import "server-only";
import { ROTULO_TAG, brl, mostra, naCategoria } from "./formato";
import type { lojaPublica } from "./servidor";

type Publica = ReturnType<typeof lojaPublica>;
export type FalaIa = { de: "eu" | "loja"; texto: string };
export type RespostaIa = { texto: string; produtos: string[]; opcoes: string[] };

/** O cardápio em texto curto para a IA: um prato por linha, com o id para ela citar. */
function cardapioEmTexto({ loja, categorias, produtos }: Publica) {
  const etiqueta = (t: string) => ROTULO_TAG[t] ?? loja.etiquetas?.find((e) => e.id === t)?.nome ?? "";
  return produtos
    .filter((p) => p.disponivel)
    .slice(0, 300)
    .map((p) => {
      const cats = categorias.filter((c) => naCategoria(p, c.id)).map((c) => c.nome).join(", ");
      const tags = p.tags.map(etiqueta).filter(Boolean).join(", ");
      const extras = p.complementos.map((g) => `${g.nome}: ${g.opcoes.map((o) => o.nome).join("/")}`).join("; ");
      return [`id=${p.id}`, p.nome, cats, brl(p.preco), p.serve > 1 ? `serve ${p.serve}` : "", p.descricao.slice(0, 200), tags && `etiquetas: ${tags}`, extras && `opções: ${extras.slice(0, 200)}`]
        .filter(Boolean)
        .join(" | ");
    })
    .join("\n");
}

/** Só o que o dono deixou visível no cardápio. */
function sobreLoja(loja: Publica["loja"]) {
  return [
    loja.aberta ? "aberta agora" : `fechada agora${loja.abreEm ? `, abre ${loja.abreEm}` : ""}`,
    mostra(loja, "horario") && loja.horario && `horário: ${loja.horario}`,
    mostra(loja, "endereco") && loja.endereco && `endereço: ${loja.endereco}`,
    mostra(loja, "whatsapp") && loja.whatsapp && `WhatsApp: +${loja.whatsapp}`,
    mostra(loja, "taxaEntrega") && `taxa de entrega: ${brl(loja.taxaEntrega)}`,
    mostra(loja, "tempoEntrega") && loja.tempoEntrega && `tempo de entrega: ${loja.tempoEntrega}`,
    mostra(loja, "pedidoMinimo") && `pedido mínimo: ${brl(loja.pedidoMinimo)}`,
  ].filter(Boolean).join("; ") + ".";
}

function instrucoes(d: Publica) {
  const { loja } = d;
  return `Você é o atendente virtual do cardápio de "${loja.nome}". Fale em português do Brasil, de forma simpática e curta (até 3 frases).
Ajude o cliente a escolher pratos DESTE cardápio. Nunca invente pratos, preços ou ingredientes que não estejam abaixo.
Para restrições (sem leite, sem glúten, vegano, alergias), use as etiquetas e a descrição. Se a informação não estiver clara, diga que não dá para garantir e sugira confirmar com a loja.
Se perguntarem algo que não tem a ver com a loja ou a comida, responda gentilmente que só ajuda com o cardápio.

Sobre a loja (o que não estiver aqui, diga que não sabe e sugira falar com a loja): ${sobreLoja(loja)}

Cardápio (id | nome | categoria | preço | ...):
${cardapioEmTexto(d)}

Os ids são só para o campo "produtos": nunca escreva ids no texto, cite os pratos pelo nome.
Responda SEMPRE só com um JSON neste formato:
{"texto": "sua resposta", "produtos": ["ids dos pratos que você recomendou ou citou, no máximo 4"], "opcoes": ["até 3 perguntas curtas que o cliente pode tocar para continuar"]}`;
}

/** Pergunta à IA da Groq (GROQ_API_KEY). null = sem IA configurada ou falhou: quem chama usa o assistente simples. */
export async function perguntarIa(d: Publica, conversa: FalaIa[]): Promise<RespostaIa | null> {
  const chave = process.env.GROQ_API_KEY;
  if (!chave) return null;
  const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${chave}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.GROQ_MODELO || "openai/gpt-oss-120b",
      reasoning_effort: "low",
      temperature: 0.4,
      max_completion_tokens: 900,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: instrucoes(d) },
        ...conversa.map((m) => ({ role: m.de === "eu" ? "user" : "assistant", content: m.texto })),
      ],
    }),
    signal: AbortSignal.timeout(25_000),
  }).catch(() => null);
  if (!r?.ok) {
    if (r) console.error("Groq", r.status, (await r.text().catch(() => "")).slice(0, 300));
    return null;
  }
  const j = await r.json().catch(() => null);
  let saida: Partial<RespostaIa>;
  try { saida = JSON.parse(j?.choices?.[0]?.message?.content ?? ""); } catch { return null; }
  const ids = new Set(d.produtos.map((p) => p.id));
  // tira ids que escapem para o texto, ex.: "Refrigerante (p-refri)"
  const texto = typeof saida.texto === "string" ? d.produtos.reduce((t, p) => t.split(`(${p.id})`).join("").split(p.id).join(p.nome), saida.texto).replace(/ +([,.])/g, "$1").trim().slice(0, 1200) : "";
  if (!texto) return null;
  return {
    texto,
    // só pratos que existem: a IA não consegue mostrar prato inventado
    produtos: (Array.isArray(saida.produtos) ? saida.produtos : []).filter((x): x is string => typeof x === "string" && ids.has(x)).slice(0, 4),
    opcoes: (Array.isArray(saida.opcoes) ? saida.opcoes : []).filter((x): x is string => typeof x === "string").map((x) => x.slice(0, 60)).slice(0, 3),
  };
}
