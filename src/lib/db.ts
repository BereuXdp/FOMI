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
create table if not exists logs (
  id serial primary key,
  loja_id int not null references lojas on delete cascade,
  dados jsonb not null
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
