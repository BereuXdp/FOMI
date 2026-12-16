import { NextResponse } from "next/server";
import { q, transacao } from "@/lib/db";
import { abrirSessao, confereSenha, contaPublica, criarConta, erro, garantirDemo, planoDe, type LinhaLoja, type Usuario } from "@/lib/servidor";

/** { modo: "entrar" | "criar" | "teste", email, senha } → abre a sessão. */
export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  let id: number;

  if (b.modo === "teste") {
    id = await garantirDemo();
  } else {
    const email = typeof b.email === "string" ? b.email.trim().toLowerCase() : "";
    const senha = typeof b.senha === "string" ? b.senha : "";
    if (!/^\S+@\S+\.\S+$/.test(email)) return erro("Digite um e-mail válido.");
    if (senha.length < 6 || senha.length > 200) return erro("A senha precisa ter pelo menos 6 caracteres.");

    if (b.modo === "criar") {
      const nome = email.split("@")[0].split(/[._-]+/).filter(Boolean).map((p: string) => p[0].toUpperCase() + p.slice(1)).join(" ");
      try {
        id = await transacao((c) => criarConta(c, email, senha, nome));
      } catch {
        return erro("Já existe uma conta com este e-mail. Use Entrar.", 409);
      }
    } else {
      const [u] = await q<Usuario>("select * from usuarios where email = $1", [email]);
      if (!u || !(await confereSenha(senha, u.senha))) return erro("E-mail ou senha errados.", 401);
      id = u.id;
    }
  }

  await abrirSessao(id);
  const [u] = await q<Usuario & { dados: LinhaLoja["dados"] }>("select u.*, l.dados from usuarios u join lojas l on l.usuario_id = u.id where u.id = $1", [id]);
  return NextResponse.json({ ...contaPublica(u), plano: planoDe(u.dados) });
}
