import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";

const SB_URL = Deno.env.get("SUPABASE_URL") ?? "https://ccxiuaqirickchmrowrz.supabase.co";
const SB_ANON =
  Deno.env.get("SUPABASE_ANON_KEY") ??
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNjeGl1YXFpcmlja2NobXJvd3J6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODYxMDg2NTQsImV4cCI6MjEwMTY4NDY1NH0.TiInMdno4_yvWK-c8mg6DY7IymPaJKrtN1CwS-8dm8U";
const RESOURCE = `${SB_URL}/functions/v1/flux`;
const META = `${RESOURCE}/.well-known/oauth-protected-resource`;
const APP_URL = "https://eduardollevy.github.io/flux/";
const TZ = "America/Sao_Paulo";
const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];

const T_TX = "flux_lancamentos",
  T_CARD = "flux_cartoes",
  T_PREV = "flux_previsoes",
  T_PERF = "flux_perfil",
  T_CHK = "flux_checkins";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, content-type, mcp-protocol-version, mcp-session-id, apikey, x-client-info",
  "Access-Control-Expose-Headers": "WWW-Authenticate, Mcp-Session-Id"
};

const json = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: { ...CORS, ...(body === null ? {} : { "Content-Type": "application/json" }), ...extra }
  });

type Tx = {
  id: string;
  type: string;
  desc: string;
  value: number;
  date: string;
  cardId: string;
  rep: string;
  createdAt: number;
  resg?: boolean;
  until?: string;
  count?: number;
  installments?: number;
  tags?: string[];
  skip?: string[];
  endBefore?: string | null;
  mday?: string;
  nth?: number | null;
  aday?: number | null;
  bdate?: string | null;
  [k: string]: unknown;
};

type Card = { id: string; name: string; color: string; createdAt: number };
type Prev = { id: string; desc: string; value: number; createdAt: number; [k: string]: unknown };
type Data = {
  uid: string;
  txs: Tx[];
  cards: Card[];
  prev: Prev[];
  perf: Record<string, any> | null;
  checkins: Set<string>;
};

const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;

const parse = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};

const mk = (y: number, m0: number, d: number) => new Date(Date.UTC(y, m0, d));
const addDays = (d: Date, n: number) => mk(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + n);
const dim = (y: number, m0: number) => mk(y, m0 + 1, 0).getUTCDate();
const miOf = (d: Date) => d.getUTCFullYear() * 12 + d.getUTCMonth();
const miY = (mi: number) => Math.floor(mi / 12);
const miM = (mi: number) => ((mi % 12) + 12) % 12;
const miFirst = (mi: number) => `${miY(mi)}-${pad(miM(mi) + 1)}-01`;
const miLast = (mi: number) => `${miY(mi)}-${pad(miM(mi) + 1)}-${pad(dim(miY(mi), miM(mi)))}`;
const miOfStr = (s: string) => miOf(parse(s));
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());

const addMonthsClamp = (d: Date, n: number, origDay: number) => {
  const t = mk(d.getUTCFullYear(), d.getUTCMonth() + n, 1);
  return mk(t.getUTCFullYear(), t.getUTCMonth(), Math.min(origDay, dim(t.getUTCFullYear(), t.getUTCMonth())));
};

const HOL: Record<number, Set<string>> = {};

function easter(y: number) {
  const a = y % 19,
    b = Math.floor(y / 100),
    c = y % 100,
    d = Math.floor(b / 4),
    e = b % 4,
    f = Math.floor((b + 8) / 25),
    g = Math.floor((b - f + 1) / 3),
    h = (19 * a + b - d - g + 15) % 30,
    i = Math.floor(c / 4),
    k = c % 4,
    l = (32 + 2 * e + 2 * i - h - k) % 7,
    m = Math.floor((a + 11 * h + 22 * l) / 451),
    mo = Math.floor((h + l - 7 * m + 114) / 31),
    da = ((h + l - 7 * m + 114) % 31) + 1;
  return mk(y, mo - 1, da);
}

function holidays(y: number) {
  if (HOL[y]) return HOL[y];
  const set = new Set(["01-01", "04-21", "05-01", "09-07", "10-12", "11-02", "11-15", "11-20", "12-25"].map(x => `${y}-${x}`));
  set.add(ymd(addDays(easter(y), -2)));
  return (HOL[y] = set);
}

const isBiz = (d: Date) => {
  const w = d.getUTCDay();
  return w !== 0 && w !== 6 && !holidays(d.getUTCFullYear()).has(ymd(d));
};

const nextBiz = (d: Date) => {
  while (!isBiz(d)) d = addDays(d, 1);
  return d;
};

const prevBiz = (d: Date) => {
  while (!isBiz(d)) d = addDays(d, -1);
  return d;
};

const shiftBiz = (d: Date, mode: string) => (mode === "biz" ? nextBiz(d) : mode === "prev" ? prevBiz(d) : d);

function nthBiz(y: number, m0: number, n: number) {
  let c = 0,
    lastB: Date | null = null;
  for (let day = 1, L = dim(y, m0); day <= L; day++) {
    const d = mk(y, m0, day);
    if (isBiz(d)) {
      c++;
      lastB = d;
      if (c === n) return d;
    }
  }
  return lastB as Date;
}

function monthDate(mode: string, y: number, m0: number, day: number, nth?: number | null) {
  if (mode === "nth") return nthBiz(y, m0, nth || 5);
  return shiftBiz(mk(y, m0, Math.min(day, dim(y, m0))), mode);
}

function txRule(tx: Tx) {
  const rep = tx.rep || "none",
    m = tx.mday || "same";
  if (rep === "none" || (rep === "installment" && !tx.mday)) return "same";
  if (rep === "daily") return m === "biz" ? "biz" : "same";
  if (m === "nth") return rep === "monthly" || rep === "installment" ? "nth" : "same";
  return m === "biz" || m === "prev" ? m : "same";
}

function txBase(tx: Tx) {
  const start = parse(tx.date),
    rule = txRule(tx);
  if ((rule === "biz" || rule === "prev") && tx.rep !== "daily") {
    if (tx.bdate) return parse(tx.bdate);
    if (tx.aday)
      return mk(start.getUTCFullYear(), start.getUTCMonth(), Math.min(tx.aday, dim(start.getUTCFullYear(), start.getUTCMonth())));
  }
  return start;
}

const isResg = (tx: Tx) => tx.type === "economia" && !!tx.resg;

type Cb = (date: string, value: number, n: number, total: number, base: string) => boolean | void;

function expand(tx: Tx, from: string, to: string, cb: Cb) {
  if (!tx.date) return;
  const start = parse(tx.date),
    rule = txRule(tx),
    base = txBase(tx);
  const od = rule !== "same" && tx.aday && tx.rep !== "weekly" ? tx.aday : base.getUTCDate();
  const skip = tx.skip && tx.skip.length ? new Set(tx.skip) : null;
  const rep = tx.rep || "none";
  const count =
    rep === "none"
      ? 1
      : rep === "installment"
        ? Math.max(1, (tx.installments as number) | 0)
        : tx.until === "count"
          ? Math.max(1, (tx.count as number) | 0)
          : Infinity;
  const inst = rep === "installment";
  const per = inst ? r2(Math.floor((tx.value / count) * 100) / 100) : tx.value;
  const sg = isResg(tx) ? -1 : 1;
  const emit = (d: Date, i: number, b: Date) => {
    const s = ymd(d);
    if (s > to) return false;
    if (tx.endBefore && s >= tx.endBefore) return false;
    if (s < from || (skip && skip.has(s))) return true;
    const v = inst && i === count - 1 ? r2(tx.value - per * (count - 1)) : per;
    return cb(s, sg * v, i + 1, count, ymd(b)) !== false;
  };
  if (rep === "daily" && rule === "biz") {
    let d = nextBiz(start),
      i = 0;
    if (count === Infinity) {
      const f = parse(from);
      if (f > d) {
        d = nextBiz(f);
        i = 1;
      }
    }
    for (; i < count; i++) {
      if (!emit(d, i, d)) break;
      d = nextBiz(addDays(d, 1));
    }
    return;
  }
  let i0 = 0;
  if (count === Infinity || count > 400) {
    const f = parse(from);
    const diff = f.getTime() - base.getTime();
    if (rep === "daily") i0 = Math.max(0, Math.round(diff / 864e5) - 1);
    else if (rep === "weekly") i0 = Math.max(0, Math.floor(diff / (864e5 * 7)) - 1);
    else if (rep === "monthly") i0 = Math.max(0, miOf(f) - miOf(base) - 1);
    else if (rep === "yearly") i0 = Math.max(0, f.getUTCFullYear() - base.getUTCFullYear() - 1);
  }
  for (let i = i0; i < count; i++) {
    let d: Date, b: Date;
    if (rep === "none") d = b = start;
    else if ((rep === "monthly" || inst) && rule !== "same") {
      const t = mk(base.getUTCFullYear(), base.getUTCMonth() + i, 1);
      d = monthDate(rule, t.getUTCFullYear(), t.getUTCMonth(), od, tx.nth);
      b = rule === "nth" ? d : mk(t.getUTCFullYear(), t.getUTCMonth(), Math.min(od, dim(t.getUTCFullYear(), t.getUTCMonth())));
    } else if (rep === "monthly" || inst) d = b = addMonthsClamp(base, i, od);
    else if (rep === "yearly") {
      b = addMonthsClamp(base, 12 * i, od);
      d = shiftBiz(b, rule);
    } else if (rep === "weekly") {
      b = addDays(base, 7 * i);
      d = shiftBiz(b, rule);
    } else d = b = addDays(base, i);
    if (!emit(d, i, b)) break;
  }
}

function occInfo(tx: Tx, date: string) {
  let r: { date: string; value: number; n: number; total: number; base: string } | null = null;
  expand(tx, date, date, (d, v, n, t, b) => {
    r = { date: d, value: v, n, total: t, base: b };
  });
  return r as { date: string; value: number; n: number; total: number; base: string } | null;
}

function nextOcc(tx: Tx, after: string, limit: string) {
  let r: string | null = null;
  expand(tx, after, limit, d => {
    r = d;
    return false;
  });
  return r as string | null;
}

const TYPES: Record<string, string> = {
  entrada: "entrada",
  saida: "saída",
  diario: "diário",
  economia: "economia",
  cartao: "cartão"
};

const REP_IN: Record<string, string> = {
  nao_repete: "none",
  mensal: "monthly",
  semanal: "weekly",
  diario: "daily",
  anual: "yearly",
  parcelado: "installment"
};

const REP_OUT: Record<string, string> = Object.fromEntries(Object.entries(REP_IN).map(([k, v]) => [v, k]));

const DIA_IN: Record<string, string> = {
  mesmo_dia: "same",
  proximo_dia_util: "biz",
  dia_util_anterior: "prev",
  enesimo_dia_util: "nth"
};

const DIA_OUT: Record<string, string> = Object.fromEntries(Object.entries(DIA_IN).map(([k, v]) => [v, k]));

const CORES = ["preto", "grafite", "prata", "dourado", "roxo", "lilas", "azul", "ceu", "laranja", "vermelho", "rosa", "vinho"];

const uid = (p: string) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const toIso = (v?: number) => new Date(v || Date.now()).toISOString();
const toMs = (s?: string) => (s ? Date.parse(s) : Date.now());
const TX_CORE = ["id", "type", "desc", "value", "date", "cardId", "rep", "createdAt"];

const txRow = (u: string, t: Tx) => {
  const regras: Record<string, unknown> = {};
  for (const k in t) if (!TX_CORE.includes(k)) regras[k] = t[k];
  return {
    user_id: u,
    id: t.id,
    tipo: t.type,
    descricao: t.desc || "",
    valor: r2(+t.value || 0),
    data: t.date,
    cartao_id: t.cardId || null,
    repeticao: t.rep || "none",
    regras,
    criado_em: toIso(t.createdAt)
  };
};

const txDoc = (r: any): Tx => ({
  ...(r.regras || {}),
  id: r.id,
  type: r.tipo,
  desc: r.descricao,
  value: +r.valor,
  date: r.data,
  cardId: r.cartao_id || "",
  rep: r.repeticao,
  createdAt: toMs(r.criado_em)
});

class Erro extends Error {}

const norm = (s: string) =>
  String(s || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();

async function selectAll(sb: SupabaseClient, table: string, u: string, key = "id") {
  const out: any[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from(table).select("*").eq("user_id", u).order(key).range(from, from + 999);
    if (error) throw error;
    out.push(...data);
    if (data.length < 1000) return out;
  }
}

async function load(sb: SupabaseClient, u: string): Promise<Data> {
  const [tx, cards, prev, chk, perf] = await Promise.all([
    selectAll(sb, T_TX, u),
    selectAll(sb, T_CARD, u),
    selectAll(sb, T_PREV, u),
    selectAll(sb, T_CHK, u, "dia"),
    sb
      .from(T_PERF)
      .select("*")
      .eq("user_id", u)
      .maybeSingle()
      .then(r => {
        if (r.error) throw r.error;
        return r.data;
      })
  ]);
  return {
    uid: u,
    txs: tx.map(txDoc),
    cards: cards.map((r: any) => ({ id: r.id, name: r.nome, color: r.cor || "", createdAt: toMs(r.criado_em) })),
    prev: prev.map((r: any) => ({ ...(r.dados || {}), id: r.id, desc: r.descricao, value: +r.valor, createdAt: toMs(r.criado_em) })),
    perf,
    checkins: new Set(chk.map((r: any) => r.dia))
  };
}

const prefs = (D: Data) => (D.perf && D.perf.preferencias) || {};

const prevDiv = (D: Data) => {
  const n = +prefs(D).prevDias;
  return n >= 28 && n <= 31 ? n : 30;
};

const perDayPrev = (D: Data) => r2(r2(D.prev.reduce((a, p) => a + (+p.value || 0), 0)) / prevDiv(D));

const defCardId = (D: Data) => {
  if (D.cards.length === 1) return D.cards[0].id;
  const d = D.perf && D.perf.cartao_padrao;
  return d && D.cards.some(c => c.id === d) ? d : "";
};

const cardName = (D: Data, id: string) => D.cards.find(c => c.id === id)?.name || "";

function findCard(D: Data, q?: string) {
  if (!q) {
    const d = defCardId(D);
    if (d) return d;
    if (!D.cards.length) throw new Erro("a conta ainda não tem cartões. crie um com salvar_cartao antes de lançar no cartão");
    throw new Erro(`informe o cartão. cartões da conta: ${D.cards.map(c => c.name).join(", ")}`);
  }
  const byId = D.cards.find(c => c.id === q);
  if (byId) return byId.id;
  const n = norm(q);
  const exact = D.cards.filter(c => norm(c.name) === n);
  if (exact.length === 1) return exact[0].id;
  const part = D.cards.filter(c => norm(c.name).includes(n) || n.includes(norm(c.name)));
  if (part.length === 1) return part[0].id;
  throw new Erro(
    D.cards.length
      ? `não achei um único cartão para "${q}". cartões da conta: ${D.cards.map(c => c.name).join(", ")}`
      : "a conta ainda não tem cartões. crie um com salvar_cartao antes de lançar no cartão"
  );
}

type Calc = { saldo: Map<string, number>; start: string; end: string; pd: number };

function calc(D: Data, hoje: string, end: string): Calc {
  let gStart = hoje;
  for (const tx of D.txs) if (tx.date && tx.date < gStart) gStart = tx.date;
  const day = new Map<string, number>();
  for (const tx of D.txs)
    expand(tx, gStart, end, (d, v) => {
      day.set(d, r2((day.get(d) || 0) + (tx.type === "entrada" ? v : -v)));
    });
  const saldo = new Map<string, number>();
  const pd = perDayPrev(D);
  let run = 0;
  for (let d = parse(gStart), e = parse(end); d <= e; d = addDays(d, 1)) {
    const k = ymd(d);
    if (day.has(k)) run = r2(run + (day.get(k) as number));
    if (pd && k > hoje) run = r2(run - pd);
    saldo.set(k, run);
  }
  return { saldo, start: gStart, end, pd };
}

const saldoEm = (c: Calc, d: string) => (d < c.start ? 0 : (c.saldo.get(d) ?? 0));

function occs(D: Data, from: string, to: string) {
  const out: { tx: Tx; date: string; value: number; n: number; total: number }[] = [];
  for (const tx of D.txs) expand(tx, from, to, (date, value, n, total) => void out.push({ tx, date, value, n, total }));
  return out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.tx.createdAt - b.tx.createdAt));
}

function repText(tx: Tx) {
  const rep = tx.rep || "none";
  if (rep === "none") return "não repete";
  if (rep === "installment") return `parcelado em ${tx.installments}x`;
  const base = { monthly: "todo mês", weekly: "toda semana", daily: "todo dia", yearly: "todo ano" }[rep] || rep;
  const rule = txRule(tx);
  const r =
    rule === "biz"
      ? rep === "daily"
        ? ", só em dias úteis"
        : ", ou próximo dia útil"
      : rule === "prev"
        ? ", ou dia útil anterior"
        : rule === "nth"
          ? `, no dia útil número ${tx.nth || 5}`
          : "";
  const fim = tx.until === "count" ? `, ${tx.count} vezes` : "";
  const corte = tx.endBefore ? `, até antes de ${tx.endBefore}` : "";
  return base + r + fim + corte;
}

const occOut = (D: Data, o: { tx: Tx; date: string; value: number; n: number; total: number }) => ({
  id: o.tx.id,
  data: o.date,
  tipo: o.tx.type,
  descricao: o.tx.desc,
  valor: r2(Math.abs(o.value)),
  ...(isResg(o.tx) ? { resgate: true } : {}),
  ...(o.tx.type === "cartao" ? { cartao: cardName(D, o.tx.cardId) || "cartão apagado" } : {}),
  ...(o.tx.rep && o.tx.rep !== "none" ? { repeticao: repText(o.tx) } : {}),
  ...(o.tx.rep === "installment" || (o.tx.rep !== "none" && o.total !== Infinity) ? { ocorrencia: `${o.n}/${o.total}` } : {})
});

const txOut = (D: Data, tx: Tx, hoje: string) => {
  const lim = miLast(miOf(parse(hoje)) + 60);
  const prox = nextOcc(tx, hoje, lim);
  const parc = tx.rep === "installment" ? r2(Math.floor((tx.value / Math.max(1, tx.installments || 1)) * 100) / 100) : null;
  return {
    id: tx.id,
    tipo: tx.type,
    descricao: tx.desc,
    valor: tx.value,
    ...(parc ? { valor_parcela: parc } : {}),
    primeira_data: tx.date,
    repeticao: REP_OUT[tx.rep || "none"],
    regra: repText(tx),
    ...(isResg(tx) ? { resgate: true } : {}),
    ...(tx.type === "cartao" ? { cartao: cardName(D, tx.cardId) || "cartão apagado" } : {}),
    proxima_ocorrencia: prox,
    ...(tx.skip && tx.skip.length ? { datas_puladas: tx.skip } : {})
  };
};

function monthStats(D: Data, mi: number, hoje: string, c: Calc) {
  const CUR = miOfStr(hoje);
  const list = occs(D, miFirst(mi), miLast(mi));
  const o: Record<string, number> = { entrada: 0, saida: 0, diario: 0, economia: 0, cartao: 0 };
  const porCartao: Record<string, number> = {};
  for (const x of list) {
    o[x.tx.type] = r2(o[x.tx.type] + x.value);
    if (x.tx.type === "cartao") {
      const n = cardName(D, x.tx.cardId) || "cartão apagado";
      porCartao[n] = r2((porCartao[n] || 0) + x.value);
    }
  }
  const days = dim(miY(mi), miM(mi));
  const hojeD = parse(hoje).getUTCDate();
  const prevDays = mi < CUR ? 0 : mi > CUR ? days : days - hojeD;
  const P = r2(c.pd * prevDays);
  const passed = mi < CUR ? days : mi > CUR ? 0 : hojeD;
  return {
    mes: `${miY(mi)}-${pad(miM(mi) + 1)}`,
    entradas: o.entrada,
    saidas: o.saida,
    diarios: o.diario,
    previsao_de_diario_restante: P,
    economias: o.economia,
    cartao: o.cartao,
    cartao_por_cartao: porCartao,
    performance: r2(o.entrada - o.saida - o.diario - o.economia - o.cartao - P),
    economizado_percentual: o.entrada > 0 ? r2((o.economia / o.entrada) * 100) : 0,
    custo_de_vida: r2(o.saida + o.diario + o.cartao + P),
    diario_medio: r2(o.diario / (passed || days)),
    saldo_no_fim_do_mes: saldoEm(c, miLast(mi)),
    lancamentos: list.length
  };
}

const dateOk = (s: unknown) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && ymd(parse(s)) === s;

function checkDate(s: unknown, hoje: string, campo = "data") {
  if (!dateOk(s)) throw new Erro(`${campo} inválida. use o formato AAAA-MM-DD`);
  const CUR = miOfStr(hoje);
  if ((s as string) < miFirst(CUR - 60) || (s as string) > miLast(CUR + 60))
    throw new Erro("a data precisa estar dentro de 5 anos para trás ou para frente");
  return s as string;
}

const money = (v: unknown, campo = "valor") => {
  const n = typeof v === "string" ? Number(v.replace(/\./g, "").replace(",", ".")) : Number(v);
  if (!(n > 0)) throw new Erro(`informe um ${campo} maior que zero`);
  return r2(n);
};

function ruleDate(rep: string, mday: string, ds: string, aday: number, nth: number | null) {
  if (mday === "same") return ds;
  const d = parse(ds);
  if (rep === "daily") return ymd(nextBiz(d));
  if (rep === "monthly" || rep === "installment") return ymd(monthDate(mday, d.getUTCFullYear(), d.getUTCMonth(), aday, nth));
  return ymd(shiftBiz(d, mday));
}

function buildTx(D: Data, a: any, hoje: string, prev?: Tx): Tx {
  const type = a.tipo ?? prev?.type;
  if (!TYPES[type]) throw new Erro("tipo inválido. use entrada, saida, diario, economia ou cartao");
  const rep = a.repeticao !== undefined ? REP_IN[a.repeticao] : prev ? prev.rep || "none" : "none";
  if (!rep) throw new Erro("repetição inválida. use nao_repete, mensal, semanal, diario, anual ou parcelado");
  const installments =
    rep === "installment" ? Math.round(Number(a.parcelas ?? (prev?.rep === "installment" ? prev.installments : 0))) : 2;
  if (rep === "installment" && !(installments >= 2 && installments <= 120)) throw new Erro("informe de 2 a 120 parcelas");
  let value: number;
  if (rep === "installment" && a.valor_parcela !== undefined) value = r2(money(a.valor_parcela, "valor da parcela") * installments);
  else if (a.valor !== undefined) value = money(a.valor);
  else if (prev) {
    const unit = prev.rep === "installment" ? r2(prev.value / Math.max(1, prev.installments || 1)) : prev.value;
    value = rep === "installment" ? r2(unit * installments) : unit;
  }
  else throw new Erro("informe o valor");
  const vezes = a.vezes !== undefined ? Math.round(Number(a.vezes)) : null;
  if (vezes !== null && !(vezes >= 2 && vezes <= 999)) throw new Erro("vezes precisa ser de 2 a 999");
  const until = rep === "none" || rep === "installment" ? "forever" : vezes ? "count" : a.vezes === undefined && prev ? prev.until || "forever" : "forever";
  const count = vezes || (prev && prev.until === "count" ? prev.count || 2 : 2);
  const dia = a.dia_util !== undefined ? DIA_IN[a.dia_util] : prev ? txRule(prev) : "same";
  if (!dia) throw new Erro("dia_util inválido. use mesmo_dia, proximo_dia_util, dia_util_anterior ou enesimo_dia_util");
  const ok =
    rep === "daily"
      ? ["same", "biz"]
      : rep === "monthly" || rep === "installment"
        ? ["same", "biz", "prev", "nth"]
        : rep === "weekly" || rep === "yearly"
          ? ["same", "biz", "prev"]
          : ["same"];
  const mday = ok.includes(dia) ? dia : "same";
  const nth = mday === "nth" ? Math.round(Number(a.enesimo_dia_util ?? prev?.nth ?? 5)) : null;
  if (nth !== null && !(nth >= 1 && nth <= 22)) throw new Erro("enesimo_dia_util precisa ser de 1 a 22");
  const baseDate = checkDate(a.data ?? (prev ? (prev.bdate as string) || prev.date : hoje), hoje);
  const shifts = mday === "biz" || mday === "prev";
  const monthly = rep === "monthly" || rep === "installment";
  const aday = shifts && monthly && rep !== "daily" ? +baseDate.slice(8) : null;
  const date = ruleDate(rep, mday, baseDate, aday || +baseDate.slice(8), nth);
  const cardId = type === "cartao" ? findCard(D, a.cartao ?? (prev?.type === "cartao" ? prev.cardId : undefined)) : "";
  const desc = String(a.descricao ?? prev?.desc ?? "").trim().slice(0, 60) || TYPES[type];
  return {
    id: prev?.id || uid("t"),
    type,
    resg: type === "economia" && !!(a.resgate ?? prev?.resg),
    desc,
    value,
    date,
    rep,
    until,
    count,
    installments,
    tags: prev?.tags || [],
    cardId,
    skip: [],
    endBefore: null,
    mday,
    nth,
    aday,
    bdate: shifts && rep !== "daily" ? baseDate : null,
    createdAt: prev?.createdAt || Date.now()
  };
}

async function upsertTx(sb: SupabaseClient, u: string, list: Tx[]) {
  if (!list.length) return;
  const { error } = await sb.from(T_TX).upsert(list.map(t => txRow(u, t)), { onConflict: "user_id,id" });
  if (error) throw error;
}

async function delTx(sb: SupabaseClient, u: string, id: string) {
  const { error } = await sb.from(T_TX).delete().eq("user_id", u).eq("id", id);
  if (error) throw error;
}

function getTx(D: Data, id: string) {
  const tx = D.txs.find(t => t.id === id);
  if (!tx) throw new Erro("lançamento não encontrado. use buscar_lancamentos ou listar_lancamentos para achar o id");
  return tx;
}

const strip = (t: Tx) => {
  const { id: _id, ...rest } = t;
  return rest;
};

async function after(sb: SupabaseClient, u: string, hoje: string) {
  const D = await load(sb, u);
  const CUR = miOfStr(hoje);
  const c = calc(D, hoje, miLast(CUR));
  return { saldo_hoje: saldoEm(c, hoje), saldo_no_fim_do_mes: saldoEm(c, miLast(CUR)) };
}

const STR = { type: "string" };
const NUM = { type: "number" };
const DATE = { type: "string", description: "data no formato AAAA-MM-DD" };
const TIPO = { type: "string", enum: ["entrada", "saida", "diario", "economia", "cartao"] };

const TX_FIELDS = {
  tipo: { ...TIPO, description: "entrada (dinheiro que chega), saida (conta ou gasto grande), diario (gasto do dia a dia), economia (dinheiro guardado), cartao (compra no cartão de crédito)" },
  valor: { ...NUM, description: "valor em reais. em parcelado, é o valor total da compra" },
  valor_parcela: { ...NUM, description: "só para parcelado: valor de cada parcela, no lugar do valor total" },
  descricao: { ...STR, description: "nome curto, até 60 letras. se ficar vazio, usa o nome do tipo" },
  data: { ...DATE, description: "data do lançamento ou da primeira ocorrência (AAAA-MM-DD). padrão: hoje" },
  cartao: { ...STR, description: "nome do cartão, só para tipo cartao. se ficar vazio, usa o cartão padrão" },
  repeticao: { type: "string", enum: ["nao_repete", "mensal", "semanal", "diario", "anual", "parcelado"] },
  parcelas: { type: "integer", minimum: 2, maximum: 120, description: "número de parcelas, só para parcelado" },
  vezes: { type: "integer", minimum: 2, maximum: 999, description: "quantas vezes repete. sem isso, repete sem data para acabar" },
  dia_util: {
    type: "string",
    enum: ["mesmo_dia", "proximo_dia_util", "dia_util_anterior", "enesimo_dia_util"],
    description: "o que fazer quando a data cai em fim de semana ou feriado. enesimo_dia_util vale para mensal e parcelado"
  },
  enesimo_dia_util: { type: "integer", minimum: 1, maximum: 22, description: "qual dia útil do mês, com dia_util enesimo_dia_util" },
  resgate: { type: "boolean", description: "só para economia: true quando é dinheiro tirado da economia (volta para o saldo)" }
};

const RO = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const WR = { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false };
const DS = { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false };

type Ctx = { sb: SupabaseClient; u: string; hoje: string };

type Tool = {
  name: string;
  title: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations: Record<string, unknown>;
  run: (a: any, c: Ctx) => Promise<unknown>;
};

const obj = (properties: Record<string, unknown> = {}, required: string[] = []) => ({
  type: "object",
  properties,
  ...(required.length ? { required } : {}),
  additionalProperties: false
});

const TOOLS: Tool[] = [
  {
    name: "resumo_da_conta",
    title: "resumo da conta",
    description:
      "visão geral do FLUX: saldo de hoje, saldo previsto no fim do mês, menor saldo dos próximos 60 dias, primeiro dia que fica negativo, totais do mês, cartões e o que vence nos próximos 7 dias. use primeiro para qualquer dúvida geral sobre a conta",
    inputSchema: obj(),
    annotations: { title: "resumo da conta", ...RO },
    run: async (_a, { sb, u, hoje }) => {
      const D = await load(sb, u);
      const CUR = miOfStr(hoje);
      const c = calc(D, hoje, miLast(CUR + 3));
      let min = { data: hoje, saldo: saldoEm(c, hoje) },
        neg: { data: string; saldo: number } | null = null;
      for (let d = parse(hoje), e = addDays(parse(hoje), 90), i = 0; d <= e; d = addDays(d, 1), i++) {
        const k = ymd(d),
          v = saldoEm(c, k);
        if (i <= 60 && v < min.saldo) min = { data: k, saldo: v };
        if (!neg && v < -0.004) neg = { data: k, saldo: v };
      }
      const prox = occs(D, hoje, ymd(addDays(parse(hoje), 7))).map(o => occOut(D, o));
      const p = D.perf || {};
      return {
        hoje,
        nome: [p.nome, p.sobrenome].filter(Boolean).join(" "),
        saldo_hoje: saldoEm(c, hoje),
        saldo_no_fim_do_mes: saldoEm(c, miLast(CUR)),
        menor_saldo_proximos_60_dias: min,
        primeiro_dia_negativo_proximos_90_dias: neg,
        previsao_de_diario_por_dia: c.pd,
        mes_atual: monthStats(D, CUR, hoje, c),
        cartoes: D.cards.map(x => ({ nome: x.name, padrao: x.id === defCardId(D) })),
        proximos_7_dias: prox.slice(0, 40),
        dias_conferidos_recentes: [...D.checkins].filter(d => d <= hoje).sort().slice(-5),
        total_de_lancamentos_cadastrados: D.txs.length
      };
    }
  },
  {
    name: "consultar_saldos",
    title: "consultar saldos",
    description:
      "saldo previsto dia a dia num período (o saldo do FLUX já desconta a previsão de diário nos dias futuros). responde coisas como quanto vou ter dia 20, quando o saldo fica negativo, qual o menor saldo até o fim do ano",
    inputSchema: obj({
      de: { ...DATE, description: "começo (AAAA-MM-DD). padrão: hoje" },
      ate: { ...DATE, description: "fim (AAAA-MM-DD). padrão: 30 dias depois do começo. até 400 dias" },
      apenas_dias_com_mudanca: { type: "boolean", description: "true para trazer só os dias em que o saldo muda por um lançamento" }
    }),
    annotations: { title: "consultar saldos", ...RO },
    run: async (a, { sb, u, hoje }) => {
      const de = a.de ? checkDate(a.de, hoje, "de") : hoje;
      const ate = a.ate ? checkDate(a.ate, hoje, "ate") : ymd(addDays(parse(de), 30));
      if (ate < de) throw new Erro("a data final precisa ser depois da inicial");
      if ((parse(ate).getTime() - parse(de).getTime()) / 864e5 > 400) throw new Erro("o período pode ter até 400 dias");
      const D = await load(sb, u);
      const c = calc(D, hoje, ate > hoje ? ate : hoje);
      const mov = new Set(occs(D, de, ate).map(o => o.date));
      const dias: [string, number][] = [];
      let min: [string, number] | null = null,
        max: [string, number] | null = null;
      for (let d = parse(de), e = parse(ate); d <= e; d = addDays(d, 1)) {
        const k = ymd(d),
          v = saldoEm(c, k);
        if (!min || v < min[1]) min = [k, v];
        if (!max || v > max[1]) max = [k, v];
        if (!a.apenas_dias_com_mudanca || mov.has(k) || k === de || k === ate) dias.push([k, v]);
      }
      return {
        de,
        ate,
        saldo_inicial: saldoEm(c, de),
        saldo_final: saldoEm(c, ate),
        menor: { data: min![0], saldo: min![1] },
        maior: { data: max![0], saldo: max![1] },
        previsao_de_diario_por_dia: c.pd,
        dias: dias.map(([data, saldo]) => ({ data, saldo }))
      };
    }
  },
  {
    name: "listar_lancamentos",
    title: "listar lançamentos",
    description:
      "lista o que acontece em cada dia de um período (cada parcela ou repetição aparece na sua data), com filtros. use para extrato, quanto gastei com algo, o que vence, fatura do cartão",
    inputSchema: obj({
      de: { ...DATE, description: "começo. padrão: primeiro dia do mês atual" },
      ate: { ...DATE, description: "fim. padrão: último dia do mês do começo. até 2 anos" },
      tipo: TIPO,
      cartao: { ...STR, description: "nome do cartão" },
      busca: { ...STR, description: "texto para procurar na descrição" },
      limite: { type: "integer", minimum: 1, maximum: 1000, description: "padrão 300" }
    }),
    annotations: { title: "listar lançamentos", ...RO },
    run: async (a, { sb, u, hoje }) => {
      const CUR = miOfStr(hoje);
      const de = a.de ? checkDate(a.de, hoje, "de") : miFirst(CUR);
      const ate = a.ate ? checkDate(a.ate, hoje, "ate") : miLast(miOfStr(de));
      if (ate < de) throw new Erro("a data final precisa ser depois da inicial");
      if ((parse(ate).getTime() - parse(de).getTime()) / 864e5 > 731) throw new Erro("o período pode ter até 2 anos");
      const D = await load(sb, u);
      const card = a.cartao ? findCard(D, a.cartao) : null;
      const q = a.busca ? norm(a.busca) : "";
      const list = occs(D, de, ate).filter(
        o => (!a.tipo || o.tx.type === a.tipo) && (!card || o.tx.cardId === card) && (!q || norm(o.tx.desc).includes(q))
      );
      const tot: Record<string, number> = {};
      for (const o of list) tot[o.tx.type] = r2((tot[o.tx.type] || 0) + o.value);
      const lim = a.limite || 300;
      return {
        de,
        ate,
        quantidade: list.length,
        totais_por_tipo: tot,
        lancamentos: list.slice(0, lim).map(o => occOut(D, o)),
        ...(list.length > lim ? { aviso: `mostrando ${lim} de ${list.length}. diminua o período ou use filtros` } : {})
      };
    }
  },
  {
    name: "buscar_lancamentos",
    title: "buscar lançamentos cadastrados",
    description:
      "procura os lançamentos como foram cadastrados (uma linha por cadastro, com a regra de repetição, parcelas e próxima data). use para achar o id antes de editar ou apagar, e para ver assinaturas, contas fixas e parcelamentos",
    inputSchema: obj({
      busca: { ...STR, description: "texto na descrição" },
      tipo: TIPO,
      valor: { ...NUM, description: "valor aproximado (tolerância de 1 real)" },
      apenas_recorrentes: { type: "boolean" },
      apenas_ativos: { type: "boolean", description: "true para trazer só o que ainda tem ocorrência de hoje em diante" },
      limite: { type: "integer", minimum: 1, maximum: 500, description: "padrão 100" }
    }),
    annotations: { title: "buscar lançamentos", ...RO },
    run: async (a, { sb, u, hoje }) => {
      const D = await load(sb, u);
      const q = a.busca ? norm(a.busca) : "";
      const lim = miLast(miOfStr(hoje) + 60);
      const list = D.txs
        .filter(
          t =>
            (!q || norm(t.desc).includes(q)) &&
            (!a.tipo || t.type === a.tipo) &&
            (a.valor === undefined ||
              Math.abs(t.value - a.valor) <= 1 ||
              (t.rep === "installment" && Math.abs(t.value / (t.installments || 1) - a.valor) <= 1)) &&
            (!a.apenas_recorrentes || (t.rep || "none") !== "none") &&
            (!a.apenas_ativos || !!nextOcc(t, hoje, lim))
        )
        .sort((x, y) => (x.date < y.date ? 1 : x.date > y.date ? -1 : 0));
      const n = a.limite || 100;
      return { quantidade: list.length, lancamentos: list.slice(0, n).map(t => txOut(D, t, hoje)) };
    }
  },
  {
    name: "totais_por_mes",
    title: "totais por mês",
    description:
      "totais de cada mês: entradas, saídas, diários, economias, cartão (e por cartão), performance (quanto sobra), percentual economizado, custo de vida, diário médio e saldo no fim do mês. serve para comparar meses e ver o futuro",
    inputSchema: obj({
      de_mes: { ...STR, description: "mês inicial AAAA-MM. padrão: mês atual" },
      ate_mes: { ...STR, description: "mês final AAAA-MM. padrão: igual ao inicial. até 24 meses" }
    }),
    annotations: { title: "totais por mês", ...RO },
    run: async (a, { sb, u, hoje }) => {
      const CUR = miOfStr(hoje);
      const mi = (s: string | undefined, def: number) => {
        if (!s) return def;
        if (!/^\d{4}-\d{2}$/.test(s)) throw new Erro("mês inválido. use AAAA-MM");
        const [y, m] = s.split("-").map(Number);
        const v = y * 12 + m - 1;
        if (m < 1 || m > 12 || v < CUR - 60 || v > CUR + 60) throw new Erro("o mês precisa estar dentro de 5 anos para trás ou para frente");
        return v;
      };
      const a0 = mi(a.de_mes, CUR),
        a1 = mi(a.ate_mes, a0);
      if (a1 < a0) throw new Erro("o mês final precisa ser depois do inicial");
      if (a1 - a0 > 23) throw new Erro("até 24 meses por vez");
      const D = await load(sb, u);
      const c = calc(D, hoje, miLast(Math.max(a1, CUR)));
      const meses = [];
      for (let m = a0; m <= a1; m++) meses.push(monthStats(D, m, hoje, c));
      return { meses };
    }
  },
  {
    name: "configuracoes",
    title: "configurações",
    description: "cartões, cartão padrão, previsão de diário (gastos do dia a dia esperados por mês) e dados do perfil",
    inputSchema: obj(),
    annotations: { title: "configurações", ...RO },
    run: async (_a, { sb, u }) => {
      const D = await load(sb, u);
      const p = D.perf || {};
      return {
        perfil: { nome: p.nome || "", sobrenome: p.sobrenome || "" },
        cartoes: D.cards.map(c => ({ id: c.id, nome: c.name, cor: c.color || null, padrao: c.id === defCardId(D) })),
        previsao_de_diario: {
          itens: D.prev.map(x => ({ id: x.id, descricao: x.desc, valor_por_mes: x.value })),
          total_por_mes: r2(D.prev.reduce((s, x) => s + (+x.value || 0), 0)),
          dias_do_mes_usados_na_divisao: prevDiv(D),
          valor_por_dia: perDayPrev(D)
        },
        cores_de_cartao: CORES,
        app: APP_URL
      };
    }
  },
  {
    name: "lancar",
    title: "lançar",
    description:
      "cria um ou vários lançamentos de uma vez (por exemplo, todos os itens de um extrato, nota ou foto). antes, confira o tipo certo: diario é gasto do dia a dia, saida é conta ou gasto grande, cartao é compra no cartão de crédito",
    inputSchema: obj(
      {
        lancamentos: {
          type: "array",
          minItems: 1,
          maxItems: 100,
          items: { ...obj(TX_FIELDS, ["tipo"]) }
        }
      },
      ["lancamentos"]
    ),
    annotations: { title: "lançar", ...WR },
    run: async (a, { sb, u, hoje }) => {
      const D = await load(sb, u);
      const list = (a.lancamentos || []).map((x: any, i: number) => {
        try {
          return buildTx(D, x, hoje);
        } catch (e) {
          throw new Erro(`item ${i + 1}: ${(e as Error).message}`);
        }
      });
      await upsertTx(sb, u, list);
      return {
        lancados: list.map((t: Tx) => txOut(D, t, hoje)),
        ...(await after(sb, u, hoje))
      };
    }
  },
  {
    name: "editar_lancamento",
    title: "editar lançamento",
    description:
      "muda um lançamento. mande só os campos que mudam. em lançamento que repete, escolha o escopo: todas (todas as ocorrências), so_esta (só a ocorrência da data_da_ocorrencia) ou desta_em_diante",
    inputSchema: obj(
      {
        id: STR,
        escopo: { type: "string", enum: ["todas", "so_esta", "desta_em_diante"], description: "padrão: todas" },
        data_da_ocorrencia: { ...DATE, description: "data da ocorrência que está sendo mudada, para so_esta e desta_em_diante" },
        ...TX_FIELDS
      },
      ["id"]
    ),
    annotations: { title: "editar lançamento", ...WR },
    run: async (a, { sb, u, hoje }) => {
      const D = await load(sb, u);
      const tx = getTx(D, a.id);
      const rec = (tx.rep || "none") !== "none";
      const esc = rec ? a.escopo || "todas" : "todas";
      const { id: _i, escopo: _e, data_da_ocorrencia: occ, ...campos } = a;
      if (esc === "todas") {
        const nt = buildTx(D, campos, hoje, tx);
        const keep = nt.rep === tx.rep && nt.date === tx.date && txRule(nt) === txRule(tx) && nt.nth === tx.nth;
        nt.skip = keep ? tx.skip || [] : [];
        nt.endBefore = keep ? tx.endBefore || null : null;
        await upsertTx(sb, u, [nt]);
        return { editado: txOut(D, nt, hoje), ...(await after(sb, u, hoje)) };
      }
      const od = checkDate(occ, hoje, "data_da_ocorrencia");
      const oi = occInfo(tx, od);
      if (!oi) throw new Erro("esse lançamento não acontece nessa data. use listar_lancamentos para ver as datas");
      if (esc === "so_esta") {
        const nt = buildTx(
          D,
          { data: od, ...campos, repeticao: "nao_repete", ...(campos.valor === undefined && campos.valor_parcela === undefined ? { valor: Math.abs(oi.value) } : {}) },
          hoje,
          { ...tx, id: uid("t"), createdAt: Date.now(), rep: "none", mday: "same", bdate: null, aday: null, nth: null }
        );
        await upsertTx(sb, u, [{ ...tx, skip: [...(tx.skip || []), od] }, nt]);
        return { pulado_no_original: od, novo: txOut(D, nt, hoje), ...(await after(sb, u, hoje)) };
      }
      if (oi.n === 1) {
        const nt = buildTx(D, campos, hoje, tx);
        nt.skip = tx.skip || [];
        nt.endBefore = tx.endBefore || null;
        await upsertTx(sb, u, [nt]);
        return { editado: txOut(D, nt, hoje), ...(await after(sb, u, hoje)) };
      }
      const done = oi.n - 1;
      const base: Tx = {
        ...tx,
        id: uid("t"),
        createdAt: Date.now(),
        date: oi.base,
        bdate: tx.bdate ? oi.base : null,
        count: tx.until === "count" ? Math.max(1, (tx.count || 2) - done) : tx.count,
        installments: tx.rep === "installment" ? Math.max(1, (tx.installments || 2) - done) : tx.installments,
        value: tx.rep === "installment" ? r2(Math.abs(oi.value) * Math.max(1, (tx.installments || 2) - done)) : tx.value
      };
      const nt = buildTx(D, { data: oi.base, ...campos }, hoje, base);
      nt.id = base.id;
      nt.createdAt = base.createdAt;
      if (nt.rep === "installment" && campos.parcelas === undefined) nt.installments = base.installments;
      if (nt.until === "count" && campos.vezes === undefined) nt.count = base.count;
      nt.skip = (tx.skip || []).filter(x => x > od);
      nt.endBefore = tx.endBefore || null;
      await upsertTx(sb, u, [{ ...tx, endBefore: od }, nt]);
      return { original_termina_antes_de: od, novo: txOut(D, nt, hoje), ...(await after(sb, u, hoje)) };
    }
  },
  {
    name: "apagar_lancamento",
    title: "apagar lançamento",
    description:
      "apaga um lançamento. em lançamento que repete, escolha: todas, so_esta (pula só a data_da_ocorrencia), desta_em_diante ou proximas (mantém esta e apaga as seguintes). confirme com a pessoa antes de apagar",
    inputSchema: obj(
      {
        id: STR,
        escopo: { type: "string", enum: ["todas", "so_esta", "desta_em_diante", "proximas"], description: "padrão: todas" },
        data_da_ocorrencia: DATE
      },
      ["id"]
    ),
    annotations: { title: "apagar lançamento", ...DS },
    run: async (a, { sb, u, hoje }) => {
      const D = await load(sb, u);
      const tx = getTx(D, a.id);
      const rec = (tx.rep || "none") !== "none";
      const esc = rec ? a.escopo || "todas" : "todas";
      if (esc === "todas") {
        await delTx(sb, u, tx.id);
        return { apagado: txOut(D, tx, hoje), ...(await after(sb, u, hoje)) };
      }
      const od = checkDate(a.data_da_ocorrencia, hoje, "data_da_ocorrencia");
      const oi = occInfo(tx, od);
      if (!oi) throw new Erro("esse lançamento não acontece nessa data. use listar_lancamentos para ver as datas");
      if (esc === "desta_em_diante" && oi.n === 1) {
        await delTx(sb, u, tx.id);
        return { apagado: txOut(D, tx, hoje), ...(await after(sb, u, hoje)) };
      }
      let nt: Tx;
      if (esc === "so_esta") nt = { ...tx, skip: [...(tx.skip || []), od] };
      else if (esc === "desta_em_diante") nt = { ...tx, endBefore: od };
      else {
        const nd = nextOcc(tx, ymd(addDays(parse(od), 1)), miLast(miOfStr(hoje) + 60));
        if (!nd) return { aviso: "não há ocorrências depois dessa data" };
        nt = { ...tx, endBefore: nd };
      }
      await upsertTx(sb, u, [nt]);
      return { ajustado: txOut(D, nt, hoje), ...(await after(sb, u, hoje)) };
    }
  },
  {
    name: "conferir_dia",
    title: "conferir dia",
    description: "marca ou desmarca o check-in de um dia (o sinal de que os lançamentos daquele dia foram conferidos)",
    inputSchema: obj({ data: DATE, conferido: { type: "boolean", description: "padrão: true" } }, ["data"]),
    annotations: { title: "conferir dia", ...WR, idempotentHint: true },
    run: async (a, { sb, u, hoje }) => {
      const d = checkDate(a.data, hoje);
      const on = a.conferido !== false;
      const { error } = on
        ? await sb.from(T_CHK).upsert({ user_id: u, dia: d }, { onConflict: "user_id,dia", ignoreDuplicates: true })
        : await sb.from(T_CHK).delete().eq("user_id", u).eq("dia", d);
      if (error) throw error;
      return { data: d, conferido: on };
    }
  },
  {
    name: "salvar_cartao",
    title: "salvar cartão",
    description: "cria um cartão de crédito ou muda nome, cor ou se é o padrão. sem id, cria um novo",
    inputSchema: obj({
      id: { ...STR, description: "id ou nome do cartão para editar" },
      nome: STR,
      cor: { type: "string", enum: CORES },
      padrao: { type: "boolean", description: "true para virar o cartão padrão dos lançamentos no cartão" }
    }),
    annotations: { title: "salvar cartão", ...WR },
    run: async (a, { sb, u }) => {
      const D = await load(sb, u);
      const c = a.id ? D.cards.find(x => x.id === findCard(D, a.id)) : null;
      const nome = String(a.nome ?? c?.name ?? "").trim().slice(0, 40);
      if (!nome) throw new Erro("informe um nome para o cartão");
      if (D.cards.some(x => x.id !== c?.id && norm(x.name) === norm(nome))) throw new Erro("já tem um cartão com esse nome");
      const id = c ? c.id : uid("c");
      const cor = a.cor ?? c?.color ?? CORES[(D.cards.length + 4) % CORES.length];
      const { error } = await sb
        .from(T_CARD)
        .upsert({ user_id: u, id, nome, cor, criado_em: toIso(c?.createdAt) }, { onConflict: "user_id,id" });
      if (error) throw error;
      if (a.padrao !== undefined) {
        const atual = D.perf && D.perf.cartao_padrao;
        const novo = a.padrao ? id : atual === id ? null : atual;
        const r = D.perf
          ? await sb.from(T_PERF).update({ cartao_padrao: novo }).eq("user_id", u)
          : await sb.from(T_PERF).upsert({ user_id: u, nome: "", sobrenome: "", cartao_padrao: novo, preferencias: {} }, { onConflict: "user_id" });
        if (r.error) throw r.error;
      }
      return { cartao: { id, nome, cor }, criado: !c };
    }
  },
  {
    name: "apagar_cartao",
    title: "apagar cartão",
    description: "apaga um cartão. os lançamentos dele continuam na conta. confirme com a pessoa antes",
    inputSchema: obj({ id: { ...STR, description: "id ou nome do cartão" } }, ["id"]),
    annotations: { title: "apagar cartão", ...DS },
    run: async (a, { sb, u }) => {
      const D = await load(sb, u);
      const id = findCard(D, a.id);
      const { error } = await sb.from(T_CARD).delete().eq("user_id", u).eq("id", id);
      if (error) throw error;
      if (D.perf && D.perf.cartao_padrao === id) await sb.from(T_PERF).update({ cartao_padrao: null }).eq("user_id", u);
      return { apagado: cardName(D, id), lancamentos_que_usavam: D.txs.filter(t => t.cardId === id).length };
    }
  },
  {
    name: "salvar_previsao_de_diario",
    title: "salvar previsão de diário",
    description:
      "cria ou muda um item da previsão de diário (quanto a pessoa espera gastar por mês no dia a dia, como mercado ou transporte). o total é dividido pelos dias e sai do saldo nos dias futuros",
    inputSchema: obj({
      id: { ...STR, description: "id do item para editar. sem id, cria um novo" },
      descricao: STR,
      valor_por_mes: NUM,
      dias_do_mes: { type: "integer", minimum: 28, maximum: 31, description: "por quantos dias o total é dividido (vale para a conta toda)" }
    }),
    annotations: { title: "salvar previsão de diário", ...WR },
    run: async (a, { sb, u }) => {
      const D = await load(sb, u);
      let item = null;
      if (a.id || a.descricao !== undefined || a.valor_por_mes !== undefined) {
        const p = a.id ? D.prev.find(x => x.id === a.id) : null;
        if (a.id && !p) throw new Erro("item da previsão não encontrado. use configuracoes para ver os ids");
        const valor = a.valor_por_mes !== undefined ? money(a.valor_por_mes) : p ? p.value : money(undefined);
        const descricao = String(a.descricao ?? p?.desc ?? "").trim().slice(0, 60) || "gasto do dia a dia";
        const { id: _i, desc: _d, value: _v, createdAt, ...dados } = p || ({ createdAt: Date.now() } as Prev);
        const id = p ? p.id : uid("p");
        const { error } = await sb
          .from(T_PREV)
          .upsert({ user_id: u, id, descricao, valor, dados, criado_em: toIso(createdAt) }, { onConflict: "user_id,id" });
        if (error) throw error;
        item = { id, descricao, valor_por_mes: valor };
      }
      if (a.dias_do_mes !== undefined) {
        const pref = { ...prefs(D), prevDias: a.dias_do_mes };
        const r = D.perf
          ? await sb.from(T_PERF).update({ preferencias: pref }).eq("user_id", u)
          : await sb.from(T_PERF).upsert({ user_id: u, nome: "", sobrenome: "", preferencias: pref }, { onConflict: "user_id" });
        if (r.error) throw r.error;
      }
      const N = await load(sb, u);
      return { item, total_por_mes: r2(N.prev.reduce((s, x) => s + (+x.value || 0), 0)), valor_por_dia: perDayPrev(N) };
    }
  },
  {
    name: "apagar_previsao_de_diario",
    title: "apagar previsão de diário",
    description: "apaga um item da previsão de diário",
    inputSchema: obj({ id: STR }, ["id"]),
    annotations: { title: "apagar previsão de diário", ...DS },
    run: async (a, { sb, u }) => {
      const { error } = await sb.from(T_PREV).delete().eq("user_id", u).eq("id", a.id);
      if (error) throw error;
      const N = await load(sb, u);
      return { apagado: a.id, valor_por_dia: perDayPrev(N) };
    }
  }
];

const INSTRUCTIONS = `FLUX é um app de previsão financeira dia a dia (${APP_URL}). cada lançamento tem um tipo: entrada (dinheiro que chega e soma no saldo), saida (contas e gastos maiores), diario (gastos do dia a dia), economia (dinheiro guardado, sai do saldo; com resgate, volta) e cartao (compra no cartão de crédito, entra no dia da compra). todos menos entrada descontam do saldo. o saldo é a soma de tudo até o dia, e nos dias futuros também desconta a previsão de diário (o quanto a pessoa espera gastar por dia). lançamentos podem repetir (mensal, semanal, diário, anual) ou ser parcelados, com ajuste para dia útil. hoje é contado no fuso de São Paulo.
como agir: responda em português simples, com valores no formato R$ 1.234,56 e datas como 20/12. para lançar, deduza tudo o que der da mensagem (tipo, valor, data, cartão, parcelas) e lance direto, sem perguntar o que já está claro; pergunte só o que faltar de verdade. uma foto de nota, fatura ou extrato pode virar vários lançamentos numa chamada só de lancar. antes de editar ou apagar, ache o id com buscar_lancamentos ou listar_lancamentos; antes de apagar, confirme com a pessoa. depois de lançar, diga o que foi lançado e o saldo que ficou.`;

async function handle(msg: any, ctx: Ctx | null, proto: string) {
  const id = msg.id;
  const ok = (result: unknown) => ({ jsonrpc: "2.0", id, result });
  const fail = (code: number, message: string) => ({ jsonrpc: "2.0", id, error: { code, message } });
  if (msg.id === undefined) return null;
  switch (msg.method) {
    case "initialize": {
      const v = msg.params?.protocolVersion;
      return ok({
        protocolVersion: VERSIONS.includes(v) ? v : proto,
        capabilities: { tools: { listChanged: false }, prompts: { listChanged: false }, resources: { listChanged: false } },
        serverInfo: { name: "flux", title: "FLUX", version: "1.0.0", websiteUrl: APP_URL },
        instructions: INSTRUCTIONS
      });
    }
    case "ping":
      return ok({});
    case "tools/list":
      return ok({
        tools: TOOLS.map(({ run: _r, ...t }) => t)
      });
    case "tools/call": {
      const t = TOOLS.find(x => x.name === msg.params?.name);
      if (!t) return fail(-32602, "ferramenta desconhecida");
      try {
        const out = await t.run(msg.params?.arguments || {}, ctx as Ctx);
        return ok({ content: [{ type: "text", text: JSON.stringify(out) }], structuredContent: out, isError: false });
      } catch (e) {
        const m = e instanceof Erro ? e.message : "não deu para concluir agora. tente de novo em instantes";
        if (!(e instanceof Erro)) console.error(e);
        return ok({ content: [{ type: "text", text: m }], isError: true });
      }
    }
    case "prompts/list":
      return ok({
        prompts: [
          { name: "como_estou", title: "como estou este mês", description: "resumo do mês e alertas de saldo" },
          { name: "lancar_foto", title: "lançar a partir de uma foto", description: "transforma uma nota, fatura ou extrato em lançamentos" }
        ]
      });
    case "prompts/get": {
      const p = {
        como_estou:
          "use resumo_da_conta e me diga, em poucas frases, como está meu mês no FLUX: saldo hoje, como fecha o mês, se algum dia fica negativo e onde estou gastando mais.",
        lancar_foto:
          "vou mandar uma foto de nota, fatura ou extrato. leia cada item e lance tudo no FLUX com lancar numa chamada só, escolhendo o tipo certo. depois me mostre o que foi lançado."
      }[msg.params?.name as string];
      if (!p) return fail(-32602, "prompt desconhecido");
      return ok({ messages: [{ role: "user", content: { type: "text", text: p } }] });
    }
    case "resources/list":
      return ok({ resources: [] });
    case "resources/templates/list":
      return ok({ resourceTemplates: [] });
    default:
      return fail(-32601, "método não suportado");
  }
}

const challenge = (extra = "") =>
  json({ error: "unauthorized", error_description: "entre com sua conta do FLUX" }, 401, {
    "WWW-Authenticate": `Bearer resource_metadata="${META}"${extra}`
  });

Deno.serve(async req => {
  const url = new URL(req.url);
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (url.pathname.endsWith("oauth-protected-resource"))
    return json({
      resource: RESOURCE,
      authorization_servers: [`${SB_URL}/auth/v1`],
      bearer_methods_supported: ["header"],
      resource_name: "FLUX",
      resource_documentation: APP_URL
    });
  if (url.pathname.endsWith("oauth-authorization-server")) {
    const r = await fetch(`${SB_URL}/.well-known/oauth-authorization-server/auth/v1`);
    return json(await r.json(), r.status);
  }
  if (req.method === "GET" && !(req.headers.get("accept") || "").includes("text/event-stream"))
    return json({ name: "FLUX", mcp: RESOURCE, app: APP_URL });
  if (req.method !== "POST") return json(null, 405, { Allow: "POST, OPTIONS" });
  const auth = req.headers.get("authorization") || "";
  const token = auth.toLowerCase().startsWith("bearer ") ? auth.slice(7).trim() : "";
  if (!token) return challenge();
  const sb = createClient(SB_URL, SB_ANON, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
  });
  const { data, error } = await sb.auth.getUser(token);
  if (error || !data?.user) return challenge(', error="invalid_token"');
  let body: any;
  try {
    body = await req.json();
  } catch {
    return json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "json inválido" } }, 400);
  }
  const proto = req.headers.get("mcp-protocol-version") || VERSIONS[1];
  const ctx: Ctx = { sb, u: data.user.id, hoje: today() };
  if (Array.isArray(body)) {
    const out = (await Promise.all(body.map(m => handle(m, ctx, proto)))).filter(Boolean);
    return out.length ? json(out) : json(null, 202);
  }
  const out = await handle(body, ctx, proto);
  return out ? json(out) : json(null, 202);
});
