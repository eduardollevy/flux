// FLUX: traz as compras e entradas do Meu Pluggy de cada pessoa para os lançamentos dela.
// Cada pessoa conecta no próprio app (menu > banco), pela janela da Pluggy, com a conta dela do Meu Pluggy.
// As chaves da aplicação Pluggy ficam só aqui no servidor. Só lê dados do banco, nunca faz pagamento.
// Ações (corpo da chamada): status | token | salvar | desconectar | buscar (padrão).
// A Pluggy avisa conexões novas em ?aviso=1 (webhook). O agendamento do GitHub chama com x-flux-key.
import { createClient, SupabaseClient } from "npm:@supabase/supabase-js@2";

const PLUGGY = "https://api.pluggy.ai";
const env = (k: string) => Deno.env.get(k) ?? "";
const BUCKET = "flux-pluggy";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-flux-key",
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

type Cfg = { itens: string[]; inicio: string; ids: string[]; ultima?: string; banco?: string; erro?: string; contas?: Record<string, string>; cartoes?: Record<string, string> };

// data do dia no horário de Brasília (a Pluggy manda em UTC)
const diaBR = (iso: string | Date) => new Date(new Date(iso).getTime() - 3 * 3600e3).toISOString().slice(0, 10);
const r2 = (n: number) => Math.round(n * 100) / 100;

// ===== Pluggy =====
async function pluggyKey() {
  const r = await fetch(`${PLUGGY}/auth`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ clientId: env("PLUGGY_CLIENT_ID"), clientSecret: env("PLUGGY_CLIENT_SECRET") }) });
  if (!r.ok) throw new Error("chaves");
  return (await r.json()).apiKey as string;
}
async function pget(key: string, path: string, init: RequestInit = {}) {
  const r = await fetch(PLUGGY + path, { ...init, headers: { "X-API-KEY": key, "Content-Type": "application/json" } });
  if (!r.ok) throw new Error(`pluggy ${r.status}`);
  return await r.json();
}

// ===== guarda de cada pessoa: cfg/<user_id>.json =====
const caminho = (uid: string) => `cfg/${uid}.json`;
async function lerCfg(sb: SupabaseClient, uid: string): Promise<Cfg | null> {
  const { data } = await sb.storage.from(BUCKET).download(caminho(uid));
  return data ? JSON.parse(await data.text()) : null;
}
async function gravarCfg(sb: SupabaseClient, uid: string, cfg: Cfg) {
  const { error } = await sb.storage.from(BUCKET).upload(caminho(uid), new Blob([JSON.stringify(cfg)], { type: "application/json" }), { upsert: true });
  if (error) throw error;
}
// contas: cartões de crédito vindos do banco (id > nome); cartoes: cartão do banco > cartão do FLUX que a pessoa escolheu
const status = (cfg: Cfg | null) => (cfg ? { conectado: true, conexoes: cfg.itens.length, ultima: cfg.ultima ?? null, banco: cfg.banco ?? null, erro: cfg.erro ?? null, contas: cfg.contas ?? {}, cartoes: cfg.cartoes ?? {} } : { conectado: false });

// ===== busca as compras novas de uma pessoa =====
async function buscar(sb: SupabaseClient, uid: string, cfg: Cfg) {
  if (!cfg.itens.length) return 0;
  const vistos = new Set(cfg.ids);
  const hoje = diaBR(new Date());
  // olha os últimos 10 dias (compra que demora a cair), mas nunca antes do dia em que a pessoa ligou
  const desde = [cfg.inicio, diaBR(new Date(Date.now() - 10 * 864e5))].sort()[1];
  const key = await pluggyKey();

  // o que já está lançado no período, para não duplicar o que a pessoa lançou à mão
  const { data: atuais, error: e1 } = await sb.from("flux_lancamentos").select("id,tipo,valor,data,regras").eq("user_id", uid).gte("data", desde);
  if (e1) throw e1;
  const manuais = (atuais ?? []).filter((t) => !(t.regras && t.regras.origem === "pluggy"));
  const usados = new Set<string>();
  const { data: perf } = await sb.from("flux_perfil").select("cartao_padrao").eq("user_id", uid).maybeSingle();
  const { data: cartoes } = await sb.from("flux_cartoes").select("id").eq("user_id", uid);
  const cartao = perf?.cartao_padrao && cartoes?.some((c) => c.id === perf.cartao_padrao) ? perf.cartao_padrao : cartoes?.length === 1 ? cartoes[0].id : "";

  // o que a pessoa já corrigiu: mesmo texto do banco volta com o nome e o tipo que ela escolheu
  const { data: corrigidos } = await sb.from("flux_lancamentos").select("tipo,descricao,regras,criado_em").eq("user_id", uid).eq("regras->>origem", "pluggy").order("criado_em");
  const aprendido = new Map<string, { descricao: string; tipo: string; resg: boolean }>();
  for (const c of corrigidos ?? []) if (c.regras?.orig) aprendido.set(c.regras.orig, { descricao: c.descricao, tipo: c.tipo, resg: !!c.regras.resg });

  const linhas: Record<string, unknown>[] = [];
  const estornos: { valor: number; conta: string }[] = [];
  let erro = "";
  let banco = "";
  for (const item of cfg.itens) {
    const it = await pget(key, `/items/${item}`).catch(() => null);
    if (!it || it.status === "LOGIN_ERROR") { erro = "autorizacao"; continue; }
    if (it.lastUpdatedAt && it.lastUpdatedAt > banco) banco = it.lastUpdatedAt;
    const contas = (await pget(key, `/accounts?itemId=${item}`)).results ?? [];
    for (const conta of contas) {
      const credito = conta.type === "CREDIT";
      if (credito) cfg.contas = { ...(cfg.contas ?? {}), [conta.id]: [conta.marketingName || conta.name || "cartão", conta.number ? `final ${String(conta.number).slice(-4)}` : ""].filter(Boolean).join(" ") };
      const cartaoConta = (credito && cfg.cartoes?.[conta.id] && cartoes?.some((c) => c.id === cfg.cartoes![conta.id])) ? cfg.cartoes[conta.id] : cartao;
      let q: string | null = `?accountId=${conta.id}&dateFrom=${desde}&dateTo=${hoje}`;
      while (q) {
        const pg = await pget(key, `/v2/transactions${q}`);
        for (const t of pg.results ?? []) {
          if (vistos.has(t.id)) continue;
          // conta corrente: só o que já aconteceu (pendente lá é agendamento ou bloqueio)
          if (!credito && t.status === "PENDING") continue;
          // cartão: valor negativo é pagamento da fatura, que não vira lançamento
          // cartão: valor negativo é pagamento da fatura (some) ou estorno (abate a compra devolvida)
          if (credito && t.amount < 0) {
            vistos.add(t.id);
            if (!/pagamento|pgto|pag fatura/i.test(String(t.description))) estornos.push({ valor: r2(Math.abs(+t.amount || 0)), conta: conta.id });
            continue;
          }
          // conta corrente: pagamento da fatura do cartão não entra, porque cada compra já entrou pelo cartão
          if (!credito && t.type === "DEBIT" && /fatura|pagamento.*cart[aã]o|pgto.*cart/i.test(String(t.description))) { vistos.add(t.id); continue; }
          const dia = diaBR(t.date);
          if (dia < desde || dia > hoje) continue;
          const valor = r2(Math.abs(+t.amount || 0));
          if (!valor) continue;
          const orig = String(t.description || "compra").slice(0, 80);
          // aplicação vira economia; resgate vira resgate de economia
          let tipo = credito ? (cartaoConta ? "cartao" : "diario") : t.type === "CREDIT" ? "entrada" : "diario";
          // "Compra no débito|STADIUM CAFE" vira só "STADIUM CAFE"
          let resg = false, descricao = orig.includes("|") ? orig.split("|").pop()!.trim() || orig : orig;
          if (!credito && /aplica[cç][aã]o/i.test(orig)) tipo = "economia";
          if (!credito && /resgate/i.test(orig)) { tipo = "economia"; resg = true; }
          const ja = aprendido.get(orig);
          if (ja) { descricao = ja.descricao; tipo = ja.tipo; resg = ja.resg; }
          vistos.add(t.id);
          // já lançado à mão no mesmo dia e com o mesmo valor: fica o lançamento da pessoa
          const grupo = tipo === "entrada" ? ["entrada"] : tipo === "economia" ? ["economia"] : ["diario", "saida", "cartao"];
          const igual = manuais.find((m) => !usados.has(m.id) && m.data === dia && grupo.includes(m.tipo) && r2(+m.valor) === valor);
          if (igual) { usados.add(igual.id); continue; }
          linhas.push({
            user_id: uid,
            id: "tpg" + t.id.replace(/-/g, ""),
            tipo,
            descricao,
            valor,
            data: dia,
            cartao_id: tipo === "cartao" ? cartaoConta : null,
            _transf: !credito && /transf|pix|ted|doc/i.test(orig) ? conta.id : "",
            repeticao: "none",
            regras: { origem: "pluggy", orig, resg, until: "forever", count: 2, installments: 2, tags: [], skip: [], endBefore: null, mday: "same", nth: null, aday: null },
            criado_em: new Date().toISOString(),
          });
        }
        q = pg.next ?? null;
      }
    }
  }
  // transferência entre contas suas (sai de um banco e entra no outro no mesmo dia e valor): nenhuma das duas entra
  const fora = new Set<Record<string, unknown>>();
  for (const a of linhas) {
    if (!a._transf || fora.has(a) || a.tipo === "entrada") continue;
    const b = linhas.find((x) => !fora.has(x) && x !== a && x._transf && x._transf !== a._transf && x.tipo === "entrada" && x.data === a.data && x.valor === a.valor);
    if (b) { fora.add(a); fora.add(b); }
  }
  for (let i = linhas.length - 1; i >= 0; i--) { if (fora.has(linhas[i])) linhas.splice(i, 1); else delete linhas[i]._transf; }
  // estorno: apaga uma compra de cartão do banco com o mesmo valor (dos últimos 90 dias)
  for (const e of estornos) {
    const i = linhas.findIndex((x) => x.tipo === "cartao" && x.valor === e.valor);
    if (i >= 0) { linhas.splice(i, 1); continue; }
    const { data: compra } = await sb.from("flux_lancamentos").select("id").eq("user_id", uid).eq("regras->>origem", "pluggy").eq("valor", e.valor).gte("data", diaBR(new Date(Date.now() - 90 * 864e5))).limit(1);
    if (compra?.[0]) await sb.from("flux_lancamentos").delete().eq("user_id", uid).eq("id", compra[0].id);
  }
  if (linhas.length) {
    const { error } = await sb.from("flux_lancamentos").upsert(linhas, { onConflict: "user_id,id", ignoreDuplicates: true });
    if (error) throw error;
  }
  cfg.ids = [...vistos].slice(-5000);
  cfg.ultima = new Date().toISOString();
  cfg.erro = erro || undefined;
  if (banco) cfg.banco = banco;
  await gravarCfg(sb, uid, cfg);
  return linhas.length;
}

// liga uma conexão da Pluggy a uma pessoa (no máximo 5 por pessoa)
async function ligar(sb: SupabaseClient, uid: string, item: string) {
  const cfg = (await lerCfg(sb, uid)) ?? { itens: [], inicio: diaBR(new Date()), ids: [] };
  if (!cfg.itens.includes(item)) cfg.itens = [...cfg.itens, item].slice(-5);
  cfg.erro = undefined;
  await gravarCfg(sb, uid, cfg);
  return cfg;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const sb = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
    await sb.storage.createBucket(BUCKET, { public: false }).catch(() => {});
    const corpo = await req.json().catch(() => ({}));
    const url = new URL(req.url);

    // aviso da Pluggy (conexão criada ou atualizada): confere na própria Pluggy de quem é e liga à pessoa
    if (url.searchParams.get("aviso") === env("FLUX_KEY") && env("FLUX_KEY")) {
      const item = String(corpo.itemId ?? corpo.item?.id ?? "");
      if (!item) return json({ ok: true });
      const key = await pluggyKey();
      const it = await pget(key, `/items/${item}`).catch(() => null);
      const uid = String(it?.clientUserId ?? "");
      if (!uid) return json({ ok: true });
      const { data: u } = await sb.auth.admin.getUserById(uid);
      if (!u?.user) return json({ ok: true });
      const cfg = await ligar(sb, uid, item);
      await buscar(sb, uid, cfg).catch((e) => console.warn(String(e)));
      return json({ ok: true });
    }

    // agendamento: busca para todo mundo que conectou
    if (env("FLUX_KEY") && req.headers.get("x-flux-key") === env("FLUX_KEY")) {
      const { data: arqs } = await sb.storage.from(BUCKET).list("cfg", { limit: 1000 });
      let novos = 0, pessoas = 0;
      for (const a of arqs ?? []) {
        const uid = a.name.replace(/\.json$/, "");
        const cfg = await lerCfg(sb, uid);
        if (!cfg?.itens.length) continue;
        pessoas++;
        try { novos += await buscar(sb, uid, cfg); } catch (e) { console.warn(uid.slice(0, 8), String(e)); }
      }
      return json({ pessoas, novos });
    }

    // no app: quem está logado
    const jwt = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: u } = await sb.auth.getUser(jwt);
    if (!u?.user) return json({ erro: "login" }, 401);
    const uid = u.user.id;
    const acao = corpo.acao ?? "buscar";
    let cfg = await lerCfg(sb, uid);
    if (cfg && !cfg.itens.length) cfg = null;

    if (acao === "status") return json(status(cfg));

    // abre a janela da Pluggy: token de uso único, marcado com a pessoa
    if (acao === "token") {
      const key = await pluggyKey();
      const t = await pget(key, "/connect_token", {
        method: "POST",
        body: JSON.stringify({ options: { clientUserId: uid, avoidDuplicates: true, webhookUrl: `${env("SUPABASE_URL")}/functions/v1/pluggy-sync?aviso=${env("FLUX_KEY")}` } }),
      });
      return json({ token: t.accessToken });
    }

    // a janela terminou: confere que a conexão é desta pessoa e liga
    if (acao === "salvar") {
      const item = String(corpo.itemId ?? "");
      const key = await pluggyKey();
      const it = await pget(key, `/items/${item}`).catch(() => null);
      if (!it || it.clientUserId !== uid) return json({ erro: "conexao" }, 400); // só liga conexão criada pela própria pessoa
      cfg = await ligar(sb, uid, item);
      const novos = await buscar(sb, uid, cfg);
      return json({ ...status(cfg), novos });
    }

    // liga um cartão do banco a um cartão do FLUX
    if (acao === "cartao" && cfg) {
      cfg.cartoes = { ...(cfg.cartoes ?? {}), [String(corpo.conta)]: String(corpo.cartao) };
      await gravarCfg(sb, uid, cfg);
      return json(status(cfg));
    }

    if (acao === "desconectar") {
      if (cfg) {
        const key = await pluggyKey().catch(() => "");
        if (key) for (const item of cfg.itens) await pget(key, `/items/${item}`, { method: "DELETE" }).catch(() => null);
      }
      await sb.storage.from(BUCKET).remove([caminho(uid)]);
      return json(status(null));
    }

    // buscar (ao abrir o app)
    if (!cfg) return json({ novos: 0, conectado: false });
    const novos = await buscar(sb, uid, cfg);
    return json({ ...status(cfg), novos });
  } catch (e) {
    console.warn(String(e));
    return json({ erro: "falha" }, 500);
  }
});
