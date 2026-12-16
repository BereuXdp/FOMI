import { NextResponse } from "next/server";
import { q } from "@/lib/db";
import { contaPublica, EMAIL_TESTE, erro, fecharSessao, usuarioAtual } from "@/lib/servidor";

/** Quem está logado (null = ninguém). */
export async function GET() {
  const u = await usuarioAtual();
  return NextResponse.json(u ? contaPublica(u) : null);
}

/** Muda nome, e-mail e telefone. */
export async function PATCH(req: Request) {
  const u = await usuarioAtual();
  if (!u) return erro("Entre de novo.", 401);
  const b = await req.json().catch(() => ({}));
  const email = typeof b.email === "string" ? b.email.trim().toLowerCase() : u.email;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return erro("Digite um e-mail válido.");
  if (u.email === EMAIL_TESTE && email !== u.email) return erro("A conta de teste não muda de e-mail.", 403);
  const nome = typeof b.nome === "string" ? b.nome.trim().slice(0, 80) : u.nome;
  const telefone = typeof b.telefone === "string" ? b.telefone.replace(/\D/g, "").slice(0, 15) : u.telefone;
  try {
    const [novo] = await q("update usuarios set email = $1, nome = $2, telefone = $3 where id = $4 returning *", [email, nome, telefone, u.id]);
    return NextResponse.json(contaPublica(novo));
  } catch {
    return erro("Já existe uma conta com este e-mail.", 409);
  }
}

/** Sair. */
export async function DELETE() {
  await fecharSessao();
  return NextResponse.json({ ok: true });
}
