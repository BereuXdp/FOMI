import "server-only";
import { Pool, type PoolClient } from "pg";

// Tabelas criadas sozinhas na primeira consulta: não precisa rodar migração no deploy.
const SCHEMA = `
create table if not exists usuarios (
  id serial primary key,
  email text unique not null,
  senha text not null,
  nome text not null default '',
  telefone text not null default '',
  senha_trocada_em bigint
);
create table if not exists sessoes (
  token text primary key,
  usuario_id int not null references usuarios on delete cascade,
  criado_em timestamptz not null default now()
);
create table if not exists lojas (
  id serial primary key,
  usuario_id int unique not null references usuarios on delete cascade,
  slug text unique not null,
  dados jsonb not null,
  ultimo_numero int not null default 100
);
create table if not exists pedidos (
  id text primary key,
  loja_id int not null references lojas on delete cascade,
  criado_em bigint not null,
  dados jsonb not null
);
create index if not exists pedidos_loja on pedidos (loja_id, criado_em desc);
create table if not exists grupos (
  codigo text primary key,
  loja_id int not null references lojas on delete cascade,
  dados jsonb not null
);
create table if not exists posicoes (
  entregador_id text primary key,
  loja_id int not null references lojas on delete cascade,
  dados jsonb not null
);
create table if not exists avisos_pro (
  loja_id int primary key references lojas on delete cascade,
  email text not null,
  em timestamptz not null default now()
);
create table if not exists imagens (
  id text primary key,
  loja_id int not null references lojas on delete cascade,
  tipo text not null,
  dados bytea not null,
  criado_em timestamptz not null default now()
);
create table if not exists acessos (
  loja_id int not null references lojas on delete cascade,
  dia date not null,
  visitante text not null,
  mesa boolean not null default false,
  n int not null default 1,
  primary key (loja_id, dia, visitante)
);
create table if not exists acessos_hora (
  loja_id int not null references lojas on delete cascade,
  dia date not null,
  hora smallint not null,
  n int not null default 1,
  primary key (loja_id, dia, hora)
);
create table if not exists vistas (
  loja_id int not null references lojas on delete cascade,
  dia date not null,
  produto_id text not null,
  n int not null default 1,
  primary key (loja_id, dia, produto_id)
);
-- propagandas do /admin/propagandas; as duas primeiras entram só quando a tabela nasce, para não voltarem se forem apagadas
do $$ begin
  if to_regclass('anuncios') is null then
    create table anuncios (id text primary key, dados jsonb not null, criado_em timestamptz not null default clock_timestamp());
    insert into anuncios (id, dados) values
      ('trokdo', '{"botao":"","foto":"/marca/anuncio-trokdo.webp","noCardapio":true,"noPainel":true,"ativo":true,"ate":"","nome":"Trokdo","titulo":"Tem restaurante? Faça o cliente voltar com cashback.","texto":"Um QR code no cupom fiscal vira cashback para usar na próxima visita. Não precisa instalar nada no caixa.","link":"https://trokdo.com/","logo":"/marca/trokdo.svg","cor":"#fcc92b"}'),
      ('opiina', '{"botao":"","foto":"/marca/anuncio-opiina.webp","noCardapio":true,"noPainel":true,"ativo":true,"ate":"","nome":"Opiina","titulo":"Tem restaurante? Saiba o que o cliente achou da visita.","texto":"Pesquisa de satisfação por link e QR code. A nota e o comentário chegam no painel para você resolver rápido.","link":"https://opiina.com/","logo":"","cor":"#2563eb"}');
  end if;
end $$;
-- imagem de propaganda não é de nenhum cardápio
alter table imagens alter column loja_id drop not null;
create table if not exists cliques_anuncio (
  dia date not null,
  anuncio text not null,
  onde text not null,
  loja_id int not null references lojas on delete cascade,
  n int not null default 1,
  primary key (dia, anuncio, onde, loja_id)
);
create table if not exists logs (
  id serial primary key,
  loja_id int not null references lojas on delete cascade,
  dados jsonb not null
);
-- uma conta pode ter vários cardápios (filiais, eventos); a sessão lembra qual está aberto
alter table lojas drop constraint if exists lojas_usuario_id_key;
create index if not exists lojas_usuario on lojas (usuario_id, id);
alter table sessoes add column if not exists loja_id int references lojas on delete set null;
-- WhatsApp confirmado por código (é o cadastro de leads) e Pro liberado pelo admin
alter table usuarios add column if not exists whatsapp text not null default '';
alter table usuarios add column if not exists whatsapp_ok boolean not null default false;
alter table usuarios add column if not exists pro_ate timestamptz;
alter table usuarios add column if not exists criado_em timestamptz not null default now();
update usuarios set whatsapp_ok = true where email = 'teste@cardapio.test' and not whatsapp_ok;
create table if not exists codigos (
  usuario_id int primary key references usuarios on delete cascade,
  hash text not null,
  expira timestamptz not null,
  tentativas int not null default 0,
  enviado_em timestamptz not null default now(),
  envios int not null default 1,
  janela timestamptz not null default now()
);
`;

const g = globalThis as unknown as { pool?: Pool; pronto?: Promise<unknown> };
const pool = (g.pool ??= new Pool({ connectionString: process.env.DATABASE_URL, max: 10 }));

function pronto() {
  g.pronto ??= pool.query(SCHEMA).catch((e) => { g.pronto = undefined; throw e; });
  return g.pronto;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function q<T = any>(sql: string, params: unknown[] = []): Promise<T[]> {
  await pronto();
  return (await pool.query(sql, params)).rows as T[];
}

export async function transacao<T>(fn: (c: PoolClient) => Promise<T>): Promise<T> {
  await pronto();
  const c = await pool.connect();
  try {
    await c.query("begin");
    const r = await fn(c);
    await c.query("commit");
    return r;
  } catch (e) {
    await c.query("rollback");
    throw e;
  } finally {
    c.release();
  }
}
