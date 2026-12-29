"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useRef, useState } from "react";
import { Activity, ArrowRight, BookOpen, CircleAlert, FileCheck2, Gauge, Search, ShieldAlert, Sparkles } from "lucide-react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api, errorText } from "@/lib/api";

type MarketIndex = { symbol: string; last: number; previous_close: number; change: number; change_pct: number; day_high: number; day_low: number; market_status: string; market_status_note: string; updated_at: string; source: string; data_status: string; is_live: boolean };
type MarketOverview = { status: string; is_live: boolean; provider: string; updated_at: string; indices: MarketIndex[]; message: string };
type Company = { symbol: string; name: string; sector: string; exchange: string; exchanges: string[]; directory_status: string };
type Agent = { agent: string; status: string; findings: string[]; evidence: Array<{ title?: string; url?: string }>; uncertainty: string };
type Report = { symbol: string; company_name: string; sector: string; data_status: string; as_of: string | null; summary: string; fundamentals: null | Record<string, unknown>; agents: Agent[]; sources: Array<{ name: string; organization: string; kind: string; url: string; supports_claims: boolean }>; disclaimer: string };
type StockDetail = { symbol: string; company_name: string; sector: string; exchange: string; directory_status: string; quote: { price: number; previous_close: number; change: number; change_pct: number; day_high: number; day_low: number; volume: number }; fundamentals: { market_cap: number; pe_ratio: number; eps: number; revenue: number; net_profit: number; roe_pct: number; debt_to_equity: number; period: string }; updated_at: string; provider: string; data_status: string; is_live: boolean; disclaimer: string };
type StockHistory = { symbol: string; history: Array<{ date: string; open: number; high: number; low: number; close: number; volume: number }>; provider: string; data_status: string; is_live: boolean; disclaimer: string };

function PageIntro({ eyebrow, title, copy }: { eyebrow: string; title: string; copy: string }) {
  return <div className="page-intro"><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{copy}</p></div>;
}

function ErrorNotice({ text }: { text: string }) {
  return text ? <div className="error-notice"><CircleAlert size={16} />{text}</div> : null;
}

function DemoBadge({ children = "SYNTHETIC DEMO" }: { children?: string }) {
  return <span className="demo-badge"><i />{children}</span>;
}

export function DashboardModule() {
  const [market, setMarket] = useState<MarketOverview | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    async function refresh() {
      if (active) setLoading(true);
      try {
        const data = await api<MarketOverview>("/api/market/overview");
        if (active) { setMarket(data); setError(""); }
      } catch (reason) {
        if (active) setError(errorText(reason));
      } finally {
        if (active) setLoading(false);
      }
    }
    void refresh();
    const interval = window.setInterval(() => { void refresh(); }, 60_000);
    return () => { active = false; window.clearInterval(interval); };
  }, []);
  return <div className="page-content">
    <PageIntro eyebrow="YOUR MARKET BRIEF" title="Start with the evidence." copy="A calm, transparent view of Indian market research. No hype and no trading." />
    <section className="market-banner"><div className="market-banner-head"><div><span className="eyebrow">MARKET STATUS</span><h2>NSE &amp; BSE overview</h2></div><DemoBadge>DEMO DATA – NOT LIVE MARKET DATA</DemoBadge></div>
      {market && <p className="muted">{market.message}</p>}
      <ErrorNotice text={error && market ? `${error} Showing the last successfully retrieved demo snapshot from ${new Date(market.updated_at).toLocaleString("en-IN")}.` : error} />
      {loading && !market && <div className="loading-state" role="status">Loading synthetic demo indices…</div>}
      {market && <div className="index-grid">{market.indices.map((item) => <article className="index-card" key={item.symbol}>
        <div className="index-card-heading"><span>{item.symbol}</span><span className="index-session">Demo: {item.market_status}</span></div>
        <strong>{item.last.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</strong>
        <small className={item.change >= 0 ? "market-gain" : "market-loss"}>{item.change >= 0 ? "+" : ""}{item.change.toLocaleString("en-IN", { maximumFractionDigits: 2 })} ({item.change_pct >= 0 ? "+" : ""}{item.change_pct.toFixed(2)}%)</small>
        <div className="index-stats"><span>Previous close <b>{item.previous_close.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</b></span><span>Day high <b>{item.day_high.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</b></span><span>Day low <b>{item.day_low.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</b></span></div>
        <small>Demo snapshot {new Date(item.updated_at).toLocaleTimeString("en-IN")} · {item.source}</small>
        <small>{item.market_status_note}</small>
      </article>)}</div>}
      {market && <div className="refresh-status" role="status">{loading ? "Refreshing demo snapshot…" : "Refreshes every 60 seconds · Values remain deterministic."}</div>}
    </section>
    <div className="module-grid">
      <Link className="feature-card" href="/stocks"><Search /><span><b>Research a stock</b><small>Explore the company directory and see what data is—and is not—available.</small></span><ArrowRight /></Link>
      <Link className="feature-card" href="/news-verification"><ShieldAlert /><span><b>Check a claim</b><small>Review a headline without calling unverified information “fake”.</small></span><ArrowRight /></Link>
      <Link className="feature-card" href="/portfolio-simulator"><Activity /><span><b>Try a hypothetical scenario</b><small>Explore simple market shocks without real-money accounts.</small></span><ArrowRight /></Link>
      <Link className="feature-card" href="/learning-centre"><BookOpen /><span><b>Learn the basics</b><small>Plain-language financial concepts in English and Hindi.</small></span><ArrowRight /></Link>
    </div>
    <div className="notice-card"><ShieldAlert size={18} /><p><b>Trust note</b><br />Index and stock figures are deterministic synthetic samples, not live or historical exchange data. Company names, symbols, sectors, and exchange labels come from an unverified sample directory.</p></div>
  </div>;
}

export function StocksModule() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Company[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const latestSearch = useRef(0);
  async function searchCompanies(value: string) {
    setQuery(value);
    const requestId = ++latestSearch.current;
    if (!value.trim()) { setResults([]); setError(""); setBusy(false); return; }
    setResults([]);
    setError("");
    setBusy(true);
    try {
      const data = await api<{ results: Company[] }>(`/api/stocks/search?q=${encodeURIComponent(value)}`);
      if (requestId === latestSearch.current) { setResults(data.results); setError(""); }
    } catch (reason) {
      if (requestId === latestSearch.current) setError(errorText(reason));
    } finally {
      if (requestId === latestSearch.current) setBusy(false);
    }
  }
  return <div className="page-content">
    <PageIntro eyebrow="COMPANY DIRECTORY" title="Stock research" copy="Search a broad sample directory by company name, partial name, or NSE/BSE trading symbol. All market and fundamental figures are synthetic demo values." />
    <section className="panel">
      <label className="search-field"><Search size={17} /><input value={query} onChange={(event) => searchCompanies(event.target.value)} placeholder="Try Reliance, TCS, INFY..." /></label>
      {busy && <p className="loading-state" role="status">Searching the sample company directory…</p>}
      <ErrorNotice text={error} />
      {query && !busy && !results.length && !error && <p className="empty-state">No match in the sample directory. Try a company name or trading symbol.</p>}
      <div className="company-results" role="listbox" aria-label="Company search results">{results.map((company) => <Link key={company.symbol} href={`/stocks/${company.symbol}`} className="company-row" role="option"><span className="ticker-mark">{company.symbol.slice(0, 1)}</span><span><b>{company.name}</b><small>{company.symbol} · {company.exchange} · {company.sector}</small></span><DemoBadge>DEMO DIRECTORY</DemoBadge><ArrowRight size={16} /></Link>)}</div>
      {!query && <div className="empty-state">Type a company name or symbol to search.</div>}
    </section>
  </div>;
}

export function StockReportModule({ symbol }: { symbol: string }) {
  const encodedSymbol = encodeURIComponent(symbol);
  const stockState = useRemote<StockDetail>(`/api/stocks/${encodedSymbol}`);
  const historyState = useRemote<StockHistory>(`/api/stocks/${encodedSymbol}/history?days=30`);
  const reportState = useRemote<Report>(`/api/stocks/${encodedSymbol}/research`);
  const stock = stockState.data;
  const report = reportState.data;
  return <div className="page-content">
    <PageIntro eyebrow="STOCK RESEARCH" title={stock ? stock.company_name : symbol.toUpperCase()} copy="Synthetic sample quotes and fundamentals for demonstration only. Company reference details have not been verified against exchange records." />
    {stockState.loading && <div className="loading-state" role="status">Loading synthetic stock details…</div>}
    <ErrorNotice text={stockState.error} />
    {stock && <>
      <div className="report-status"><DemoBadge>DEMO DATA – NOT LIVE MARKET DATA</DemoBadge><span>{stock.symbol} · {stock.exchange} (sample directory)</span><span>Generated {new Date(stock.updated_at).toLocaleString("en-IN")}</span></div>
      <div className="notice-card"><ShieldAlert size={18} /><p><b>Synthetic demonstration information.</b><br />{stock.disclaimer} Company names, symbols, sector tags, and exchange labels are sample reference data and are not exchange-verified.</p></div>
      <section className="panel stock-quote-panel">
        <div className="panel-heading"><div><span className="eyebrow">SAMPLE PRICE</span><h2>₹{stock.quote.price.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</h2></div><DemoBadge /></div>
        <div className="stock-metric-grid">
          <MetricCard label="Previous close" value={`₹${stock.quote.previous_close.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`} />
          <MetricCard label="Change" value={`${formatSignedRupees(stock.quote.change)} (${stock.quote.change_pct >= 0 ? "+" : ""}${stock.quote.change_pct.toFixed(2)}%)`} />
          <MetricCard label="Day high" value={`₹${stock.quote.day_high.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`} />
          <MetricCard label="Day low" value={`₹${stock.quote.day_low.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`} />
          <MetricCard label="Sample volume" value={stock.quote.volume.toLocaleString("en-IN")} />
        </div>
      </section>
      <section className="panel chart-card"><div className="card-title"><div><h2>Synthetic sample history</h2><p>Generated demonstration series · not historical exchange prices</p></div><DemoBadge /></div>
        {historyState.loading && <div className="loading-state" role="status">Loading sample chart…</div>}
        <ErrorNotice text={historyState.error} />
        {historyState.data && <div className="chart-container"><ResponsiveContainer width="100%" height="100%"><AreaChart data={historyState.data.history}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="date" tick={{ fontSize: 9 }} minTickGap={24} /><YAxis tick={{ fontSize: 9 }} domain={["auto", "auto"]} /><Tooltip formatter={(value) => [`₹${Number(value).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`, "Synthetic close"]} /><Area type="monotone" dataKey="close" stroke="#6f9c68" fill="#dcebd3" strokeWidth={2} /></AreaChart></ResponsiveContainer></div>}
      </section>
      <section className="panel"><div className="panel-heading"><div><span className="eyebrow">SAMPLE FUNDAMENTALS</span><h2>Illustrative company metrics</h2></div><DemoBadge /></div>
        <p className="muted">{stock.fundamentals.period}. These figures are generated for UI demonstration and are not company-reported financials.</p>
        <div className="stock-metric-grid fundamentals-grid">
          <MetricCard label="Market cap" value={formatRupees(stock.fundamentals.market_cap)} />
          <MetricCard label="P/E ratio" value={`${stock.fundamentals.pe_ratio.toFixed(2)}×`} />
          <MetricCard label="EPS" value={formatRupees(stock.fundamentals.eps)} />
          <MetricCard label="Revenue" value={formatRupees(stock.fundamentals.revenue)} />
          <MetricCard label="Net profit" value={formatRupees(stock.fundamentals.net_profit)} />
          <MetricCard label="ROE" value={`${stock.fundamentals.roe_pct.toFixed(2)}%`} />
          <MetricCard label="Debt-to-equity" value={stock.fundamentals.debt_to_equity.toFixed(2)} />
          <MetricCard label="Sector (sample tag)" value={stock.sector} />
        </div>
      </section>
    </>}
    {reportState.loading && <div className="loading-state" role="status">Loading research notes…</div>}
    <ErrorNotice text={reportState.error} />
    {report && <>
      <section className="panel"><h2>Research notes</h2><p className="muted">{report.summary}</p></section>
      <div className="agent-grid">{report.agents.map((agent) => <AgentCard key={agent.agent} agent={agent} />)}</div>
      <section className="panel"><h2>Official source directory</h2><p className="muted">These links lead to source directories; they do not substantiate any individual claim in this report.</p><SourceList sources={report.sources} /></section>
      <div className="notice-card"><ShieldAlert size={18} /><p>{report.disclaimer}</p></div>
    </>}
  </div>;
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return <div className="stock-metric"><span>{label}</span><b>{value}</b></div>;
}

function formatRupees(value: number) {
  return `₹${value.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

function formatSignedRupees(value: number) {
  return `${value >= 0 ? "+" : "−"}₹${Math.abs(value).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

function AgentCard({ agent }: { agent: Agent }) {
  return <article className="panel agent-card"><div className="agent-card-title"><span className="agent-icon"><Sparkles size={16} /></span><span><h3>{agent.agent}</h3><DemoBadge>{agent.status.replaceAll("_", " ").toUpperCase()}</DemoBadge></span></div><ul>{agent.findings.map((finding) => <li key={finding}>{finding}</li>)}</ul><p className="uncertainty"><b>Uncertainty:</b> {agent.uncertainty}</p>{agent.evidence.length > 0 && <p>Evidence is listed in the report.</p>}</article>;
}

export function ResearchAgentsModule() {
  const [symbol, setSymbol] = useState("RELIANCE");
  const [submitted, setSubmitted] = useState("RELIANCE");
  return <div className="page-content"><PageIntro eyebrow="MULTI-PERSPECTIVE RESEARCH" title="Independent views, visible limits." copy="Rule-based demo agents separate missing data from calculations. No LLM is configured." />
    <div className="inline-form"><label>Company symbol<input value={symbol} onChange={(event) => setSymbol(event.target.value.toUpperCase())} /></label><button className="primary-button" onClick={() => setSubmitted(symbol.trim())}>Run demo analysis <ArrowRight size={15} /></button></div>
    <ResearchAgentResults symbol={submitted} />
  </div>;
}

function ResearchAgentResults({ symbol }: { symbol: string }) {
  const state = useRemote<{ mode: string; llm_configured: boolean; agents: Agent[]; verification_policy: string }>(`/api/ai-research/${encodeURIComponent(symbol)}`);
  return <div className="stack-gap"><ErrorNotice text={state.error} />{state.data && <>
    <div className="notice-card"><Sparkles size={18} /><p><b>Analysis mode: {state.data.mode.replaceAll("_", " ")}.</b><br />LLM provider: {state.data.llm_configured ? "configured" : "not configured"}. The findings do not claim live-source verification.</p></div>
    <div className="agent-grid">{state.data.agents.map((agent) => <AgentCard key={agent.agent} agent={agent} />)}</div>
  </>}</div>;
}

function useRemote<T>(path: string) {
  const [state, setState] = useState<{ path: string; data: T | null; error: string; loading: boolean }>({
    path: "",
    data: null,
    error: "",
    loading: true
  });
  useEffect(() => {
    let active = true;
    api<T>(path)
      .then((data) => { if (active) setState({ path, data, error: "", loading: false }); })
      .catch((reason) => { if (active) setState({ path, data: null, error: errorText(reason), loading: false }); });
    return () => { active = false; };
  }, [path]);
  const matchesCurrentRequest = state.path === path;
  return {
    data: matchesCurrentRequest ? state.data : null,
    error: matchesCurrentRequest ? state.error : "",
    loading: !matchesCurrentRequest || state.loading
  };
}

type Verification = { classification: string; claims: string[]; supporting_evidence: unknown[]; contradicting_evidence: unknown[]; submitted_url: string | null; source_retrieval: string; explanation: string };
export function VerificationModule() {
  const [text, setText] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [result, setResult] = useState<Verification | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(""); setResult(null);
    try { setResult(await api<Verification>("/api/news-verification/check", { method: "POST", body: JSON.stringify({ text, source_url: sourceUrl || null }) })); }
    catch (reason) { setError(errorText(reason)); }
    finally { setBusy(false); }
  }
  return <div className="page-content"><PageIntro eyebrow="CLAIM CHECKER" title="Check the claim, not the person." copy="Paste a headline, social post, or financial claim. The demo will not label it false without evidence." />
    <form className="panel form-panel" onSubmit={submit}><label>Claim or post<textarea value={text} onChange={(event) => setText(event.target.value)} maxLength={5000} required placeholder="Paste up to 5,000 characters…" /></label><label>Source URL (optional)<input type="url" value={sourceUrl} onChange={(event) => setSourceUrl(event.target.value)} placeholder="https://…" /></label><button className="primary-button" disabled={busy}>{busy ? "Checking…" : "Review claim"} <ArrowRight size={15} /></button><small className="muted">{text.length}/5000 characters · Source pages are not fetched in demo mode.</small></form>
    <ErrorNotice text={error} />
    {result && <section className="panel verification-result"><div className="result-title"><ShieldAlert size={18} /><span><b>{result.classification.replaceAll("_", " ").toUpperCase()}</b><small>Source retrieval: {result.source_retrieval.replaceAll("_", " ")}</small></span></div><p>{result.explanation}</p><h3>Extracted statements</h3>{result.claims.length ? <ul>{result.claims.map((claim, index) => <li key={`${index}-${claim}`}>{claim}</li>)}</ul> : <p className="muted">No statements extracted.</p>}<p>Supporting evidence: none retrieved. Contradicting evidence: none retrieved.</p></section>}
  </div>;
}

type Source = { name: string; organization: string; kind: string; url: string; supports_claims: boolean };
function SourceList({ sources }: { sources: Source[] }) {
  return <div className="source-list">{sources.map((source) => <a key={source.url} href={source.url} target="_blank" rel="noreferrer"><span><b>{source.name}</b><small>{source.organization} · {source.kind}</small></span><span className="source-link-mark">↗</span></a>)}</div>;
}

export function EvidenceModule() {
  const state = useRemote<{ sources: Source[]; retrieval_enabled: boolean; message: string }>("/api/evidence/sources");
  return <div className="page-content"><PageIntro eyebrow="EVIDENCE DIRECTORY" title="Start with primary sources." copy="Source quality matters. A source link is not evidence until the relevant passage is checked against the claim." /><ErrorNotice text={state.error} />{state.data && <><div className="notice-card"><FileCheck2 size={18} /><p>{state.data.message}</p></div><section className="panel"><SourceList sources={state.data.sources} /></section><p className="muted">Source retrieval {state.data.retrieval_enabled ? "enabled" : "not connected"} · No claim citations are being generated.</p></>}</div>;
}

type Forecast = { symbol: string; horizon_sample_periods: number; method: string; data_status: string; observations: number; scenarios: Array<{ name: string; change_pct: number }>; uncertainty_pct: number; limitations: string[] };
export function ForecastModule() {
  const [symbol, setSymbol] = useState("RELIANCE");
  const [horizon, setHorizon] = useState("10");
  const state = useRemote<Forecast>(`/api/forecast/${encodeURIComponent(symbol)}?horizon=${horizon}`);
  return <div className="page-content"><PageIntro eyebrow="SCENARIO EXPLORER" title="Scenarios, not promises." copy="A statistical illustration over a synthetic demo series—not a prediction of future prices or returns." />
    <div className="inline-form"><label>Symbol<input value={symbol} onChange={(event) => setSymbol(event.target.value.toUpperCase())} /></label><label>Sample periods<input type="number" min="1" max="60" value={horizon} onChange={(event) => setHorizon(event.target.value)} /></label></div>
    <ErrorNotice text={state.error} />{state.data && <><div className="chart-card panel"><div className="card-title"><div><h2>Illustrative scenario range</h2><p>{state.data.method} · {state.data.observations} synthetic observations</p></div><DemoBadge /></div><div className="chart-container"><ResponsiveContainer width="100%" height="100%"><BarChart data={state.data.scenarios}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" tick={{ fontSize: 10 }} /><YAxis tick={{ fontSize: 10 }} tickFormatter={(value: number) => `${value.toFixed(0)}%`} /><Tooltip formatter={(value) => [`${Number(value).toFixed(2)}%`, "Illustrative change"]} /><Bar dataKey="change_pct" fill="#6f9c68" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></div><p className="uncertainty">Illustrative uncertainty interval: ±{state.data.uncertainty_pct.toFixed(2)} percentage points.</p></div><section className="panel"><h2>Model limitations</h2><ul>{state.data.limitations.map((item) => <li key={item}>{item}</li>)}</ul></section></>}</div>;
}

type PortfolioResult = { total_hypothetical_amount: number; allocations: Array<{ symbol: string; company_name: string; sector: string; hypothetical_amount: number; allocation_pct: number }>; sector_allocation_status: string; scenarios: Array<{ market_move_pct: number; illustrative_portfolio_change: number }>; risk_summary: string; disclaimer: string };
export function PortfolioModule() {
  const [assets, setAssets] = useState([{ symbol: "RELIANCE", amount: "60000" }, { symbol: "INFY", amount: "40000" }]);
  const [result, setResult] = useState<PortfolioResult | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function runSimulation() {
    setBusy(true); setError("");
    try { setResult(await api<PortfolioResult>("/api/portfolio/simulate", { method: "POST", body: JSON.stringify({ assets: assets.map((asset) => ({ symbol: asset.symbol, amount: Number(asset.amount) })) }) })); }
    catch (reason) { setError(errorText(reason)); setResult(null); }
    finally { setBusy(false); }
  }
  return <div className="page-content"><PageIntro eyebrow="HYPOTHETICAL PORTFOLIO LAB" title="Explore downside scenarios." copy="Use imaginary amounts only. No brokerage connection, trades, or personalized buy/sell guidance." />
    <section className="panel"><div className="panel-heading"><h2>Example holdings</h2><DemoBadge>NO REAL MONEY</DemoBadge></div>{assets.map((asset, index) => <div className="asset-input" key={index}><select aria-label="Company symbol" value={asset.symbol} onChange={(event) => setAssets(assets.map((item, i) => i === index ? { ...item, symbol: event.target.value } : item))}>{["RELIANCE", "TCS", "INFY", "HDFCBANK", "TATAMOTORS"].map((symbolOption) => <option key={symbolOption}>{symbolOption}</option>)}</select><label className="amount-input">₹<input aria-label="Hypothetical amount" type="number" min="1" max="1000000000" value={asset.amount} onChange={(event) => setAssets(assets.map((item, i) => i === index ? { ...item, amount: event.target.value } : item))} /></label>{assets.length > 1 && <button className="remove-button" onClick={() => setAssets(assets.filter((_, i) => i !== index))} aria-label="Remove holding">×</button>}</div>)}<button className="text-button" onClick={() => setAssets([...assets, { symbol: "TCS", amount: "10000" }])} disabled={assets.length >= 20}>+ Add hypothetical holding</button><button className="primary-button" onClick={runSimulation} disabled={busy}>{busy ? "Calculating…" : "Simulate scenarios"} <ArrowRight size={15} /></button></section>
    <ErrorNotice text={error} />{result && <><section className="panel"><div className="card-title"><div><h2>Allocation</h2><p>Total hypothetical amount: ₹{result.total_hypothetical_amount.toLocaleString("en-IN")}</p></div><DemoBadge /></div><div className="allocation-list">{result.allocations.map((asset) => <div className="allocation-row" key={asset.symbol}><span><b>{asset.company_name}</b><small>{asset.sector}</small></span><span>₹{asset.hypothetical_amount.toLocaleString("en-IN")} · {asset.allocation_pct.toFixed(1)}%</span></div>)}</div></section><section className="panel"><h2>Equal market-shock scenarios</h2><div className="scenario-grid">{result.scenarios.map((scenario) => <div className="scenario-card" key={scenario.market_move_pct}><span>{scenario.market_move_pct}% market move</span><b className={scenario.market_move_pct < 0 ? "loss" : "gain"}>{scenario.illustrative_portfolio_change < 0 ? "−" : "+"}₹{Math.abs(scenario.illustrative_portfolio_change).toLocaleString("en-IN")}</b></div>)}</div><p className="muted">{result.risk_summary}</p><p className="fine-print">{result.disclaimer}</p></section></>}</div>;
}

type Topic = { term: string; en: string; hi: string };
export function LearningModule() {
  const [language, setLanguage] = useState<"en" | "hi">("en");
  const [topics, setTopics] = useState<Topic[]>([]);
  const [error, setError] = useState("");
  useEffect(() => { api<{ topics: Topic[] }>("/api/learning/topics").then((response) => setTopics(response.topics)).catch((reason) => setError(errorText(reason))); }, []);
  return <div className="page-content"><PageIntro eyebrow="LEARNING CENTRE" title="Build your market vocabulary." copy="Short, beginner-friendly explanations. Examples are educational, not investment advice." /><div className="language-choice"><button className={language === "en" ? "selected" : ""} onClick={() => setLanguage("en")}>English</button><button className={language === "hi" ? "selected" : ""} onClick={() => setLanguage("hi")}>हिन्दी</button></div><ErrorNotice text={error} /><div className="learning-grid">{topics.map((topic) => <article className="panel learning-card" key={topic.term}><span className="eyebrow">FINANCIAL BASICS</span><h2>{topic.term}</h2><p>{topic[language]}</p></article>)}</div><section className="panel quiz-panel"><h2>Quick check</h2><p>Does diversification remove every type of investment risk?</p><button onClick={(event) => { event.currentTarget.textContent = "Not quite. It can reduce concentration risk, but it cannot remove all risk."; }}>Reveal answer</button></section></div>;
}

export function SettingsModule() {
  const health = useRemote<{ status: string; mode: string; market_data: string }>("/api/health");
  const router = useRouter();
  const [profile, setProfile] = useState<{ full_name: string; email: string; created_at: string } | null>(null);
  const [fullName, setFullName] = useState("");
  const [profileError, setProfileError] = useState("");
  const [profileMessage, setProfileMessage] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    api<{ user: { full_name: string; email: string; created_at: string } }>("/api/auth/me")
      .then(({ user }) => { setProfile(user); setFullName(user.full_name); })
      .catch((reason) => setProfileError(errorText(reason)));
  }, []);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingProfile(true);
    setProfileError("");
    setProfileMessage("");
    try {
      const { user } = await api<{ user: { full_name: string; email: string; created_at: string } }>("/api/auth/profile", {
        method: "PATCH",
        body: JSON.stringify({ full_name: fullName }),
      });
      setProfile(user);
      setFullName(user.full_name);
      setProfileMessage("Your profile was updated.");
      router.refresh();
    } catch (reason) {
      setProfileError(errorText(reason));
    } finally {
      setSavingProfile(false);
    }
  }

  return <div className="page-content">
    <PageIntro eyebrow="TRANSPARENCY & SETTINGS" title="Know what is connected." copy="Manage your account and see which research providers are active." />
    <section className="panel">
      <div className="panel-heading"><h2>Your account</h2>{profile && <span className="demo-badge">AUTHENTICATED</span>}</div>
      {profileError && <ErrorNotice text={profileError} />}
      {!profile && !profileError && <p className="muted">Loading your profile…</p>}
      {profile && <form className="form-panel profile-form" onSubmit={saveProfile}>
        <label>Full name<input value={fullName} onChange={(event) => setFullName(event.target.value)} minLength={2} maxLength={120} required /></label>
        <label>Registered email<input value={profile.email} readOnly /></label>
        <label>Account created<input value={new Date(profile.created_at).toLocaleDateString()} readOnly /></label>
        <button className="primary-button" disabled={savingProfile}>{savingProfile ? "Saving…" : "Save profile"} <ArrowRight size={15} /></button>
        {profileMessage && <p className="form-message form-message-success" role="status">{profileMessage}</p>}
      </form>}
    </section>
    <ErrorNotice text={health.error} />
    {health.data && <section className="panel status-list"><StatusRow label="Research API" value={health.data.status} good={health.data.status === "ok"} /><StatusRow label="Market data" value={health.data.market_data} good={false} /><StatusRow label="Financial news / filings" value="not configured" good={false} /><StatusRow label="AI model" value="not configured — deterministic demo agents" good={false} /><StatusRow label="Portfolio trading" value="not available" good={false} /></section>}
    <div className="notice-card"><Gauge size={18} /><p>Passwords are handled by the StockSense API using Argon2 hashes. Email and password-reset delivery configuration belongs in backend environment variables.</p></div>
  </div>;
}

function StatusRow({ label, value, good }: { label: string; value: string; good: boolean }) {
  return <div className="status-row"><span>{label}</span><span className={good ? "status-good" : "status-missing"}><i />{value}</span></div>;
}
