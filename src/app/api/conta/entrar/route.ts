import { NextResponse } from "next/server";
import { q, transacao } from "@/lib/db";
import { mandarCodigo, numeroWhats } from "@/lib/whatsapp";
import { abrirSessao, confereSenha, contaPublica, criarConta, erro, garantirDemo, planoDe, type LinhaLoja, type Usuario } from "@/lib/servidor";

/** { modo: "entrar" | "criar" | "teste", email, senha } → abre a sessão. */
export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  let id: number;
  let envio: string | null = null;

  if (b.modo === "teste") {
    id = await garantirDemo();
  } else {
    const email = typeof b.email === "string" ? b.email.trim().toLowerCase() : "";
    const senha = typeof b.senha === "string" ? b.senha : "";
    if (!/^\S+@\S+\.\S+$/.test(email)) return erro("Digite um e-mail válido.");
    if (senha.length < 6 || senha.length > 200) return erro("A senha precisa ter pelo menos 6 caracteres.");

    if (b.modo === "criar") {
      const whatsapp = numeroWhats(b.whatsapp);
      if (!whatsapp) return erro("Digite o seu WhatsApp com DDD. É para lá que mandamos o código de confirmação.");
      const nome = email.split("@")[0].split(/[._-]+/).filter(Boolean).map((p: string) => p[0].toUpperCase() + p.slice(1)).join(" ");
      try {
        id = await transacao((c) => criarConta(c, email, senha, nome, undefined, undefined, whatsapp));
      } catch {
        return erro("Já existe uma conta com este e-mail. Use Entrar.", 409);
      }
      // se o envio falhar, a tela de confirmação mostra o botão de reenviar
      envio = await mandarCodigo(id, whatsapp);
    } else {
      const [u] = await q<Usuario>("select * from usuarios where email = $1", [email]);
      if (!u || !(await confereSenha(senha, u.senha))) return erro("E-mail ou senha errados.", 401);
      id = u.id;
    }
  }

  await abrirSessao(id);
  const [u] = await q<Usuario & { dados: LinhaLoja["dados"] }>("select u.*, l.dados from usuarios u join lojas l on l.usuario_id = u.id where u.id = $1 order by l.id limit 1", [id]);
  return NextResponse.json({ ...contaPublica(u), plano: planoDe(u.dados), envio });
}
