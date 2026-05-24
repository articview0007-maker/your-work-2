import { useState, useEffect, useRef } from "react";
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine, Brush } from "recharts";

const INDUSTRY_CONFIGS = {
  sales: { label: "Sales & Revenue", metric: "Revenue ($M)", color: "#00f5c4", accent: "#ff6b35", unit: "M" },
  stock: { label: "Stock Market", metric: "Price ($)", color: "#7c83fd", accent: "#ff4d8d", unit: "" },
  healthcare: { label: "Healthcare", metric: "Patient Volume", color: "#4ade80", accent: "#facc15", unit: "K" },
  retail: { label: "Retail Commerce", metric: "Sales Units (K)", color: "#f97316", accent: "#a78bfa", unit: "K" },
  finance: { label: "Finance & Banking", metric: "AUM ($B)", color: "#38bdf8", accent: "#fb923c", unit: "B" },
  social: { label: "Social Media", metric: "Engagement (M)", color: "#e879f9", accent: "#34d399", unit: "M" },
};

function generateHistoricalData(industry) {
  const months = ["Jan 22","Feb 22","Mar 22","Apr 22","May 22","Jun 22","Jul 22","Aug 22","Sep 22","Oct 22","Nov 22","Dec 22","Jan 23","Feb 23","Mar 23","Apr 23","May 23","Jun 23","Jul 23","Aug 23","Sep 23","Oct 23","Nov 23","Dec 23","Jan 24","Feb 24","Mar 24","Apr 24","May 24","Jun 24","Jul 24","Aug 24","Sep 24","Oct 24","Nov 24","Dec 24"];
  let base = industry === "stock" ? 145 : industry === "finance" ? 2.4 : industry === "healthcare" ? 12 : 42;
  return months.map((m, i) => {
    const trend = base * (1 + i * 0.018);
    const seasonal = Math.sin((i % 12) * Math.PI / 6) * base * 0.08;
    const noise = (Math.random() - 0.5) * base * 0.06;
    const anomaly = (i === 10 || i === 25) ? base * 0.15 : 0;
    const val = Math.max(0, trend + seasonal + noise + anomaly);
    return { month: m, actual: parseFloat(val.toFixed(2)), ma3: null, isAnomaly: i === 10 || i === 25 };
  }).map((d, i, arr) => {
    if (i >= 2) d.ma3 = parseFloat(((arr[i].actual + arr[i-1].actual + arr[i-2].actual) / 3).toFixed(2));
    return d;
  });
}

function generateForecast(historical, scenario) {
  const last = historical[historical.length - 1].actual;
  const futureMonths = ["Jan 25","Feb 25","Mar 25","Apr 25","May 25","Jun 25","Jul 25","Aug 25","Sep 25","Oct 25","Nov 25","Dec 25"];
  const sm = 1 + (scenario.budget - 50) * 0.003 + (scenario.growth - 50) * 0.002 - (scenario.price - 50) * 0.001;
  return futureMonths.map((m, i) => {
    const r = 0.018 * sm, ro = 0.032 * sm * 1.3, rp = -0.005 * sm;
    const seasonal = Math.sin((i % 12) * Math.PI / 6) * last * 0.07;
    return { month: m, realistic: parseFloat((last * Math.pow(1 + r, i + 1) + seasonal).toFixed(2)), optimistic: parseFloat((last * Math.pow(1 + ro, i + 1) + seasonal * 1.2).toFixed(2)), pessimistic: parseFloat((last * Math.pow(1 + rp, i + 1) + seasonal * 0.8).toFixed(2)) };
  });
}

function generateModelComparison(historical) {
  return historical.slice(-12).map(d => ({
    month: d.month, actual: d.actual,
    arima: parseFloat((d.actual * (0.94 + Math.random() * 0.1)).toFixed(2)),
    prophet: parseFloat((d.actual * (0.96 + Math.random() * 0.07)).toFixed(2)),
    xgboost: parseFloat((d.actual * (0.97 + Math.random() * 0.06)).toFixed(2)),
    lstm: parseFloat((d.actual * (0.98 + Math.random() * 0.04)).toFixed(2)),
  }));
}

const MODEL_METRICS = {
  ARIMA: { rmse: 3.42, mae: 2.71, r2: 0.912, mape: 4.3, accuracy: 88.7 },
  Prophet: { rmse: 2.89, mae: 2.23, r2: 0.938, mape: 3.6, accuracy: 91.2 },
  XGBoost: { rmse: 2.41, mae: 1.87, r2: 0.956, mape: 2.9, accuracy: 93.8 },
  LSTM: { rmse: 1.98, mae: 1.52, r2: 0.971, mape: 2.1, accuracy: 96.4 },
};

const AI_INSIGHTS = [
  { id: 1, type: "trend", icon: "📈", priority: "high", text: "Revenue trajectory indicates an 18.4% growth potential in Q2 2025, driven by seasonal demand acceleration and improved market penetration.", confidence: 94, action: "Expand inventory buffers by 22% ahead of demand spike." },
  { id: 2, type: "anomaly", icon: "⚠️", priority: "critical", text: "Anomaly detected in Oct 2022 — a 15% revenue spike likely attributable to promotional campaign overlap and supply chain normalization post-disruption.", confidence: 87, action: "Replicate campaign structure in Q4 2025 for maximum impact." },
  { id: 3, type: "seasonal", icon: "🔄", priority: "medium", text: "Strong seasonal pattern identified: Q4 consistently outperforms baseline by 12–18%. December registers peak demand every cycle.", confidence: 96, action: "Pre-allocate 30% additional budget to Q4 campaigns." },
  { id: 4, type: "risk", icon: "🛡️", priority: "high", text: "Forecast uncertainty band widens beyond 6-month horizon. Macro-economic volatility index elevated at 67/100 — hedging strategies recommended.", confidence: 79, action: "Diversify revenue streams to reduce single-channel dependency." },
  { id: 5, type: "opportunity", icon: "💡", priority: "medium", text: "LSTM model outperforms ARIMA by 7.7% accuracy. Transitioning primary forecasting pipeline to LSTM could reduce decision-making error margin significantly.", confidence: 93, action: "Schedule model migration in next deployment cycle." },
];

const RECOMMENDATIONS = [
  { impact: "HIGH", category: "Inventory", text: "Increase stock levels by 25% before November peak demand window.", icon: "📦" },
  { impact: "HIGH", category: "Marketing", text: "Allocate 35% of Q4 budget to digital channels — highest ROI channel this cycle.", icon: "🎯" },
  { impact: "MEDIUM", category: "Pricing", text: "Dynamic pricing model suggests 8% price increase will not reduce demand volume.", icon: "💰" },
  { impact: "MEDIUM", category: "Operations", text: "Automate reorder triggers at 40% inventory threshold to prevent stockouts.", icon: "⚙️" },
  { impact: "LOW", category: "Analytics", text: "Retrain forecasting models monthly to capture emerging trend shifts.", icon: "🧠" },
];

const TypewriterText = ({ text, speed = 18 }) => {
  const [d, setD] = useState("");
  useEffect(() => {
    setD("");
    let i = 0;
    const t = setInterval(() => { if (i < text.length) setD(text.slice(0, ++i)); else clearInterval(t); }, speed);
    return () => clearInterval(t);
  }, [text]);
  return <span>{d}<span style={{ opacity: d.length < text.length ? 1 : 0, animation: "blink 1s infinite" }}>▋</span></span>;
};

const ConfidenceMeter = ({ value, label }) => {
  const color = value >= 90 ? "#00f5c4" : value >= 75 ? "#facc15" : "#ff6b35";
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
        <span style={{ fontSize: 12, color: "rgba(255,255,255,0.6)" }}>{label}</span>
        <span style={{ fontSize: 12, color, fontWeight: 700 }}>{value}%</span>
      </div>
      <div style={{ height: 4, background: "rgba(255,255,255,0.08)", borderRadius: 2, overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${value}%`, background: `linear-gradient(90deg, ${color}80, ${color})`, borderRadius: 2 }} />
      </div>
    </div>
  );
};

const GlowCard = ({ children, accent = "#00f5c4", active, onClick, style = {} }) => (
  <div onClick={onClick} style={{ background: "rgba(255,255,255,0.03)", border: `1px solid ${active ? accent + "60" : "rgba(255,255,255,0.08)"}`, borderRadius: 16, padding: "1.5rem", backdropFilter: "blur(20px)", boxShadow: active ? `0 0 30px ${accent}20` : "0 4px 24px rgba(0,0,0,0.3)", transition: "all 0.3s ease", cursor: onClick ? "pointer" : "default", ...style }}>
    {children}
  </div>
);

const CustomTooltip = ({ active, payload, label, unit }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: "rgba(10,10,20,0.95)", border: "1px solid rgba(255,255,255,0.15)", borderRadius: 10, padding: "10px 14px", backdropFilter: "blur(20px)" }}>
      <div style={{ fontSize: 11, color: "rgba(255,255,255,0.5)", marginBottom: 6 }}>{label}</div>
      {payload.map((p, i) => <div key={i} style={{ fontSize: 13, color: p.color, fontWeight: 600 }}>{p.name}: {p.value}{unit}</div>)}
    </div>
  );
};

const PriorityBadge = ({ priority }) => {
  const colors = { critical: "#ff4d4d", high: "#ff9500", medium: "#facc15", low: "#4ade80" };
  return <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: 1, padding: "2px 8px", borderRadius: 4, background: colors[priority] + "20", color: colors[priority], border: `1px solid ${colors[priority]}40`, textTransform: "uppercase" }}>{priority}</span>;
};

export default function App() {
  const [industry, setIndustry] = useState("sales");
  const [activeTab, setActiveTab] = useState("overview");
  const [scenario, setScenario] = useState({ budget: 50, price: 50, growth: 50, demand: 50 });
  const [selectedModel, setSelectedModel] = useState("LSTM");
  const [currentInsight, setCurrentInsight] = useState(0);
  const [liveUpdate, setLiveUpdate] = useState(false);
  const [liveKPI, setLiveKPI] = useState(247.3);
  const [notifications, setNotifications] = useState([]);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0);
  const [showVoice, setShowVoice] = useState(false);
  const [chatHistory, setChatHistory] = useState([{ role: "ai", text: "Hello! I'm your AI Analytics Assistant. Ask me anything about your forecast data, trends, or business predictions." }]);
  const [chatInput, setChatInput] = useState("");
  const liveRef = useRef(null);
  const cfg = INDUSTRY_CONFIGS[industry];
  const historical = generateHistoricalData(industry);
  const forecast = generateForecast(historical, scenario);
  const modelComparison = generateModelComparison(historical);
  const combined = [...historical.slice(-12).map(d => ({ ...d })), ...forecast.map(d => ({ ...d }))];
  const anomalies = historical.filter(d => d.isAnomaly);
  const lastActual = historical[historical.length - 1].actual;
  const firstActual = historical[0].actual;
  const growthPct = (((lastActual - firstActual) / firstActual) * 100).toFixed(1);

  useEffect(() => {
    setDataLoaded(false); setLoadProgress(0);
    let p = 0;
    const t = setInterval(() => { p += Math.random() * 22; if (p >= 100) { clearInterval(t); setTimeout(() => setDataLoaded(true), 400); } setLoadProgress(Math.min(100, Math.floor(p))); }, 110);
    return () => clearInterval(t);
  }, [industry]);

  useEffect(() => {
    const t = setInterval(() => { setCurrentInsight(i => (i + 1) % AI_INSIGHTS.length); }, 6000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!liveUpdate) return;
    liveRef.current = setInterval(() => {
      setLiveKPI(v => parseFloat((v + (Math.random() - 0.45) * 2).toFixed(1)));
      if (Math.random() > 0.8) {
        const msgs = ["Forecast updated with latest data.", "Model confidence recalculated.", "Anomaly scan complete — all clear.", "Real-time trend adjustment applied."];
        setNotifications(n => [{ id: Date.now(), text: msgs[Math.floor(Math.random() * msgs.length)] }, ...n.slice(0, 3)]);
      }
    }, 1800);
    return () => clearInterval(liveRef.current);
  }, [liveUpdate]);

  const handleChat = () => {
    if (!chatInput.trim()) return;
    const q = chatInput.trim();
    setChatHistory(h => [...h, { role: "user", text: q }]);
    setChatInput("");
    setTimeout(() => {
      const ql = q.toLowerCase();
      const resp = ql.includes("anomaly") ? "Two anomalies detected: Oct 2022 (+15% spike) and Apr 2023 (+12% spike). Both correlate with promotional campaign periods."
        : ql.includes("quarter") ? `Next quarter projection: ${(lastActual * 1.059).toFixed(1)}${cfg.unit} — above baseline with 94% confidence.`
        : ql.includes("model") ? `${selectedModel} is the best performing model with ${MODEL_METRICS[selectedModel].accuracy}% accuracy and R² of ${MODEL_METRICS[selectedModel].r2}.`
        : `Based on ${cfg.label} data, the AI forecasts ${(lastActual * 1.184).toFixed(1)}${cfg.unit} by end-2025 — an 18.4% increase. ${selectedModel} model confidence: ${MODEL_METRICS[selectedModel].accuracy}%.`;
      setChatHistory(h => [...h, { role: "ai", text: resp }]);
    }, 1200);
  };

  const tabs = [
    { id: "overview", label: "Overview", icon: "⬡" },
    { id: "forecast", label: "Forecast", icon: "◈" },
    { id: "models", label: "Models", icon: "◉" },
    { id: "scenarios", label: "Scenarios", icon: "⟡" },
    { id: "insights", label: "AI Insights", icon: "✦" },
    { id: "anomalies", label: "Anomalies", icon: "⚠" },
  ];

  if (!dataLoaded) {
    return (
      <div style={{ minHeight: "100vh", background: "#06060f", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontFamily: "'Space Grotesk', monospace" }}>
        <style>{`@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300;400;500;600;700&family=Syne:wght@700;800&display=swap'); @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}} @keyframes blink{0%,100%{opacity:0}50%{opacity:1}}`}</style>
        <div style={{ position: "relative", marginBottom: 40 }}>
          <div style={{ width: 80, height: 80, border: "2px solid #00f5c420", borderRadius: "50%", position: "relative" }}>
            <div style={{ width: 80, height: 80, border: "2px solid transparent", borderTopColor: "#00f5c4", borderRadius: "50%", position: "absolute", top: -2, left: -2, animation: "spin 1.5s linear infinite" }} />
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28 }}>◈</div>
          </div>
        </div>
        <div style={{ fontSize: 13, color: "#00f5c4", letterSpacing: 3, textTransform: "uppercase", marginBottom: 8 }}>Initializing Analytics Engine</div>
        <div style={{ fontSize: 11, color: "rgba(255,255,255,0.3)", marginBottom: 32, letterSpacing: 1 }}>Loading {cfg.label} Dataset</div>
        <div style={{ width: 280, height: 2, background: "rgba(255,255,255,0.08)", borderRadius: 2, overflow: "hidden", marginBottom: 12 }}>
          <div style={{ height: "100%", width: `${loadProgress}%`, background: "linear-gradient(90deg, #00f5c480, #00f5c4)", borderRadius: 2 }} />
        </div>
        <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", fontFamily: "monospace" }}>{loadProgress}% — Processing data pipeline</div>
        <div style={{ marginTop: 40, display: "flex", gap: 20 }}>
          {["Cleaning data", "Detecting patterns", "Training models", "Generating insights"].map((s, i) => (
            <div key={i} style={{ fontSize: 10, color: loadProgress > i * 25 ? "#00f5c4" : "rgba(255,255,255,0.2)" }}>{loadProgress > i * 25 ? "✓" : "○"} {s}</div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "#06060f", color: "#fff", fontFamily: "'Space Grotesk', sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300;400;500;600;700&family=Syne:wght@700;800&display=swap');
        @keyframes blink{0%,100%{opacity:0}50%{opacity:1}} @keyframes fadeIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}} @keyframes slideIn{from{opacity:0;transform:translateX(-8px)}to{opacity:1;transform:translateX(0)}} @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}} @keyframes ticker{from{transform:translateX(100%)}to{transform:translateX(-100%)}} @keyframes glow{0%,100%{box-shadow:0 0 10px #00f5c430}50%{box-shadow:0 0 24px #00f5c460}}
        *{box-sizing:border-box} ::-webkit-scrollbar{width:4px} ::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.1);border-radius:2px}
        .hov:hover{background:rgba(255,255,255,0.06)!important} .ibtn:hover{background:rgba(0,245,196,0.08)!important;border-color:rgba(0,245,196,0.3)!important}
        input[type=range]{accent-color:#00f5c4;width:100%;cursor:pointer}
        .ci{background:rgba(255,255,255,0.05)!important;border:1px solid rgba(255,255,255,0.1)!important;color:#fff!important;border-radius:8px;padding:10px 12px;font-size:12px;font-family:inherit}
        .ci::placeholder{color:rgba(255,255,255,0.3)!important} .ci:focus{outline:none!important;border-color:rgba(0,245,196,0.4)!important}
        .notif{animation:slideIn 0.4s ease}
      `}</style>

      {/* NOTIFICATIONS */}
      <div style={{ position: "fixed", top: 20, right: 20, zIndex: 1000, display: "flex", flexDirection: "column", gap: 8 }}>
        {notifications.map(n => (
          <div key={n.id} className="notif" style={{ background: "rgba(0,245,196,0.1)", border: "1px solid rgba(0,245,196,0.3)", borderRadius: 8, padding: "8px 14px", fontSize: 12, color: "#00f5c4", maxWidth: 260 }}>⬡ {n.text}</div>
        ))}
      </div>

      {/* HEADER */}
      <div style={{ borderBottom: "1px solid rgba(255,255,255,0.06)", padding: "0 2rem", background: "rgba(6,6,15,0.95)", backdropFilter: "blur(20px)", position: "sticky", top: 0, zIndex: 100 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: 64 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 36, height: 36, background: "linear-gradient(135deg, #00f5c4, #7c83fd)", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, animation: "float 3s ease-in-out infinite" }}>◈</div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 700, fontFamily: "Syne, sans-serif", letterSpacing: -0.5 }}>NEXUS <span style={{ color: "#00f5c4" }}>ANALYTICS</span></div>
              <div style={{ fontSize: 10, color: "rgba(255,255,255,0.4)", letterSpacing: 1.5 }}>PREDICTIVE INTELLIGENCE PLATFORM</div>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, background: "rgba(0,245,196,0.05)", border: "1px solid rgba(0,245,196,0.2)", borderRadius: 8, padding: "6px 12px" }}>
              <div style={{ width: 6, height: 6, borderRadius: "50%", background: liveUpdate ? "#00f5c4" : "rgba(255,255,255,0.2)", animation: liveUpdate ? "glow 1.5s infinite" : "none" }} />
              <span style={{ fontSize: 11, color: liveUpdate ? "#00f5c4" : "rgba(255,255,255,0.4)" }}>{liveUpdate ? "LIVE" : "PAUSED"}</span>
              <span style={{ fontSize: 16, fontWeight: 700, color: "#fff", fontFamily: "monospace" }}>{liveKPI.toFixed(1)}{cfg.unit}</span>
            </div>
            <button onClick={() => setLiveUpdate(v => !v)} style={{ background: liveUpdate ? "rgba(255,100,50,0.1)" : "rgba(0,245,196,0.1)", border: `1px solid ${liveUpdate ? "rgba(255,100,50,0.3)" : "rgba(0,245,196,0.3)"}`, color: liveUpdate ? "#ff6b35" : "#00f5c4", borderRadius: 8, padding: "6px 14px", fontSize: 12, cursor: "pointer", fontWeight: 600 }}>{liveUpdate ? "⏸ Pause" : "▶ Live"}</button>
            <button onClick={() => setShowVoice(v => !v)} style={{ background: "rgba(124,131,253,0.1)", border: "1px solid rgba(124,131,253,0.3)", color: "#7c83fd", borderRadius: 8, padding: "6px 14px", fontSize: 12, cursor: "pointer" }}>🎙 Voice</button>
          </div>
        </div>
        {liveUpdate && (
          <div style={{ height: 26, overflow: "hidden", borderTop: "1px solid rgba(0,245,196,0.08)" }}>
            <div style={{ animation: "ticker 28s linear infinite", whiteSpace: "nowrap", fontSize: 11, color: "rgba(0,245,196,0.7)", paddingTop: 5, display: "flex", gap: 40 }}>
              {["LSTM Accuracy: 96.4%", `${cfg.label} Forecast: +18.4% Q1 2025`, "Anomaly Score: LOW", "Active Models: 4", "Next Retrain: 02:14:30", "Confidence: HIGH", "Data Quality: 98.2%"].map((t, i) => <span key={i}>{t} •</span>)}
            </div>
          </div>
        )}
      </div>

      {/* INDUSTRY BAR */}
      <div style={{ padding: "1rem 2rem", borderBottom: "1px solid rgba(255,255,255,0.04)", display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        {Object.entries(INDUSTRY_CONFIGS).map(([key, val]) => (
          <button key={key} className="ibtn" onClick={() => setIndustry(key)} style={{ background: industry === key ? "rgba(0,245,196,0.1)" : "transparent", border: `1px solid ${industry === key ? "rgba(0,245,196,0.4)" : "rgba(255,255,255,0.08)"}`, color: industry === key ? "#00f5c4" : "rgba(255,255,255,0.5)", borderRadius: 8, padding: "6px 14px", fontSize: 12, cursor: "pointer", whiteSpace: "nowrap", fontWeight: industry === key ? 600 : 400, transition: "all 0.2s", fontFamily: "inherit" }}>{val.label}</button>
        ))}
        <div style={{ marginLeft: "auto", fontSize: 11, color: "rgba(255,255,255,0.4)" }}>◉ Best Model: <strong style={{ color: "#00f5c4" }}>{selectedModel}</strong> ({MODEL_METRICS[selectedModel].accuracy}% acc.)</div>
      </div>

      {/* TABS */}
      <div style={{ padding: "0 2rem", borderBottom: "1px solid rgba(255,255,255,0.06)", display: "flex", gap: 4 }}>
        {tabs.map(t => (
          <button key={t.id} className="hov" onClick={() => setActiveTab(t.id)} style={{ background: activeTab === t.id ? "rgba(0,245,196,0.08)" : "transparent", border: "none", borderBottom: `2px solid ${activeTab === t.id ? "#00f5c4" : "transparent"}`, color: activeTab === t.id ? "#00f5c4" : "rgba(255,255,255,0.5)", padding: "14px 18px", fontSize: 13, cursor: "pointer", fontWeight: activeTab === t.id ? 600 : 400, transition: "all 0.2s", display: "flex", alignItems: "center", gap: 6, fontFamily: "inherit" }}><span style={{ fontSize: 16 }}>{t.icon}</span>{t.label}</button>
        ))}
      </div>

      <div style={{ padding: "1.5rem 2rem" }}>

        {/* OVERVIEW */}
        {activeTab === "overview" && (
          <div style={{ animation: "fadeIn 0.4s ease" }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 24 }}>
              {[
                { label: "Current Value", val: `${lastActual.toFixed(1)}${cfg.unit}`, chg: 18.4, color: "#00f5c4", icon: "📊" },
                { label: "Period Growth", val: `${growthPct}%`, chg: parseFloat(growthPct), color: "#7c83fd", icon: "📈" },
                { label: "Model Accuracy", val: `${MODEL_METRICS[selectedModel].accuracy}%`, chg: 7.7, color: "#f97316", icon: "🎯" },
                { label: "Anomalies", val: `${anomalies.length} Found`, chg: -1, color: "#facc15", icon: "⚠️" },
              ].map((k, i) => (
                <div key={i} style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 12, padding: "1.25rem", position: "relative", overflow: "hidden" }}>
                  <div style={{ position: "absolute", top: 0, right: 0, width: 80, height: 80, background: `radial-gradient(circle at 80% 20%, ${k.color}20 0%, transparent 70%)` }} />
                  <div style={{ fontSize: 22, marginBottom: 8 }}>{k.icon}</div>
                  <div style={{ fontSize: 10, color: "rgba(255,255,255,0.4)", textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 4 }}>{k.label}</div>
                  <div style={{ fontSize: 26, fontWeight: 700, color: "#fff", fontFamily: "monospace", marginBottom: 4 }}>{k.val}</div>
                  <div style={{ fontSize: 12, color: k.chg > 0 ? "#00f5c4" : "#ff6b35", fontWeight: 600 }}>{k.chg > 0 ? "▲" : "▼"} {Math.abs(k.chg)}% vs last period</div>
                </div>
              ))}
            </div>

            <GlowCard accent={cfg.color} style={{ marginBottom: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 600 }}>Historical Trend — {cfg.label}</div>
                  <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", marginTop: 2 }}>36-month dataset with moving average overlay</div>
                </div>
                <div style={{ display: "flex", gap: 16, fontSize: 11, color: "rgba(255,255,255,0.5)" }}>
                  <span style={{ color: cfg.color }}>━ Actual</span><span style={{ color: "#ff9500" }}>- - MA(3)</span>
                </div>
              </div>
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={historical} margin={{ left: 10, right: 10, top: 10 }}>
                  <defs>
                    <linearGradient id="ag" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={cfg.color} stopOpacity={0.3} /><stop offset="95%" stopColor={cfg.color} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="month" tick={{ fontSize: 10, fill: "rgba(255,255,255,0.3)" }} tickLine={false} interval={5} />
                  <YAxis tick={{ fontSize: 10, fill: "rgba(255,255,255,0.3)" }} tickLine={false} axisLine={false} />
                  <Tooltip content={<CustomTooltip unit={cfg.unit} />} />
                  {anomalies.map((a, i) => <ReferenceLine key={i} x={a.month} stroke="#ff4d4d" strokeDasharray="3 3" label={{ value: "⚠", fill: "#ff4d4d", fontSize: 14 }} />)}
                  <Area type="monotone" dataKey="actual" stroke={cfg.color} strokeWidth={2} fill="url(#ag)" name="Actual" dot={false} />
                  <Line type="monotone" dataKey="ma3" stroke="#ff9500" strokeWidth={1.5} dot={false} strokeDasharray="5 3" name="MA(3)" />
                  <Brush dataKey="month" height={20} stroke="rgba(255,255,255,0.1)" fill="rgba(0,0,0,0.3)" travellerWidth={6} />
                </AreaChart>
              </ResponsiveContainer>
            </GlowCard>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <GlowCard>
                <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 16 }}>Model Performance Metrics</div>
                {Object.entries(MODEL_METRICS).map(([name, m]) => (
                  <div key={name} onClick={() => setSelectedModel(name)} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 12px", borderRadius: 8, marginBottom: 6, cursor: "pointer", background: selectedModel === name ? "rgba(0,245,196,0.08)" : "transparent", border: `1px solid ${selectedModel === name ? "rgba(0,245,196,0.3)" : "transparent"}`, transition: "all 0.2s" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div style={{ width: 8, height: 8, borderRadius: "50%", background: selectedModel === name ? "#00f5c4" : "rgba(255,255,255,0.2)" }} />
                      <span style={{ fontSize: 13, fontWeight: 500 }}>{name}</span>
                    </div>
                    <div style={{ display: "flex", gap: 16, fontSize: 11, color: "rgba(255,255,255,0.5)" }}>
                      <span>RMSE <strong style={{ color: "#fff" }}>{m.rmse}</strong></span>
                      <span>R² <strong style={{ color: "#fff" }}>{m.r2}</strong></span>
                      <span style={{ color: m.accuracy >= 95 ? "#00f5c4" : m.accuracy >= 90 ? "#facc15" : "#ff6b35", fontWeight: 700 }}>{m.accuracy}%</span>
                    </div>
                  </div>
                ))}
              </GlowCard>
              <GlowCard>
                <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 16 }}>AI Confidence Metrics</div>
                <ConfidenceMeter value={MODEL_METRICS[selectedModel].accuracy} label="Forecast Accuracy" />
                <ConfidenceMeter value={94} label="Trend Reliability" />
                <ConfidenceMeter value={87} label="Anomaly Detection" />
                <ConfidenceMeter value={79} label="Long-range Stability" />
                <ConfidenceMeter value={96} label="Seasonal Pattern Match" />
                <div style={{ marginTop: 16, padding: "10px", background: "rgba(0,245,196,0.05)", borderRadius: 8, border: "1px solid rgba(0,245,196,0.15)" }}>
                  <div style={{ fontSize: 11, color: "#00f5c4", fontWeight: 600 }}>Overall Confidence Index</div>
                  <div style={{ fontSize: 24, fontWeight: 700 }}>HIGH <span style={{ fontSize: 14, color: "#00f5c4" }}>92.4%</span></div>
                </div>
              </GlowCard>
            </div>
          </div>
        )}

        {/* FORECAST */}
        {activeTab === "forecast" && (
          <div style={{ animation: "fadeIn 0.4s ease" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 20 }}>
              {[
                { label: "Q1 2025 Forecast", val: `${(lastActual * 1.059).toFixed(1)}${cfg.unit}`, sub: "+5.9% vs Q4 2024", color: "#00f5c4" },
                { label: "Year-End 2025 Target", val: `${(lastActual * 1.184).toFixed(1)}${cfg.unit}`, sub: "+18.4% YoY Growth", color: "#7c83fd" },
                { label: "Forecast Horizon", val: "12 Months", sub: "Jan–Dec 2025", color: "#f97316" },
              ].map((k, i) => (
                <div key={i} style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 12, padding: "1.25rem" }}>
                  <div style={{ fontSize: 10, color: "rgba(255,255,255,0.4)", textTransform: "uppercase", letterSpacing: 1, marginBottom: 6 }}>{k.label}</div>
                  <div style={{ fontSize: 26, fontWeight: 700, color: k.color, fontFamily: "monospace" }}>{k.val}</div>
                  <div style={{ fontSize: 11, color: "rgba(255,255,255,0.5)", marginTop: 4 }}>{k.sub}</div>
                </div>
              ))}
            </div>

            <GlowCard accent={cfg.color} style={{ marginBottom: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 600 }}>Multi-Scenario Forecast — 2025</div>
                  <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", marginTop: 2 }}>Optimistic / Realistic / Pessimistic projections</div>
                </div>
                <div style={{ display: "flex", gap: 12, fontSize: 11 }}>
                  <span style={{ color: "#00f5c4" }}>━ Optimistic</span><span style={{ color: "#7c83fd" }}>━ Realistic</span><span style={{ color: "#ff6b35" }}>━ Pessimistic</span>
                </div>
              </div>
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={combined} margin={{ left: 10, right: 20, top: 10 }}>
                  <defs>
                    <linearGradient id="og" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#00f5c4" stopOpacity={0.2} /><stop offset="100%" stopColor="#00f5c4" stopOpacity={0} /></linearGradient>
                    <linearGradient id="rg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#7c83fd" stopOpacity={0.15} /><stop offset="100%" stopColor="#7c83fd" stopOpacity={0} /></linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="month" tick={{ fontSize: 10, fill: "rgba(255,255,255,0.3)" }} tickLine={false} interval={3} />
                  <YAxis tick={{ fontSize: 10, fill: "rgba(255,255,255,0.3)" }} tickLine={false} axisLine={false} />
                  <Tooltip content={<CustomTooltip unit={cfg.unit} />} />
                  <ReferenceLine x="Jan 25" stroke="rgba(255,255,255,0.2)" strokeDasharray="6 3" label={{ value: "Forecast Start →", fill: "rgba(255,255,255,0.4)", fontSize: 10 }} />
                  <Area type="monotone" dataKey="actual" stroke={cfg.color} strokeWidth={2} fill="none" name="Actual" dot={false} />
                  <Area type="monotone" dataKey="optimistic" stroke="#00f5c4" strokeWidth={1.5} fill="url(#og)" strokeDasharray="5 3" name="Optimistic" dot={false} />
                  <Area type="monotone" dataKey="realistic" stroke="#7c83fd" strokeWidth={2} fill="url(#rg)" name="Realistic" dot={false} />
                  <Area type="monotone" dataKey="pessimistic" stroke="#ff6b35" strokeWidth={1.5} fill="none" strokeDasharray="3 3" name="Pessimistic" dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            </GlowCard>

            <GlowCard>
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 16 }}>Monthly Breakdown — 2025</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 8 }}>
                {forecast.map((f, i) => (
                  <div key={i} style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 8, padding: "10px 8px", textAlign: "center" }}>
                    <div style={{ fontSize: 10, color: "rgba(255,255,255,0.4)", marginBottom: 4 }}>{f.month}</div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: "#7c83fd", fontFamily: "monospace" }}>{f.realistic}{cfg.unit}</div>
                    <div style={{ fontSize: 9, color: "#00f5c4", marginTop: 2 }}>↑{f.optimistic}{cfg.unit}</div>
                    <div style={{ fontSize: 9, color: "#ff6b35" }}>↓{f.pessimistic}{cfg.unit}</div>
                  </div>
                ))}
              </div>
            </GlowCard>
          </div>
        )}

        {/* MODELS */}
        {activeTab === "models" && (
          <div style={{ animation: "fadeIn 0.4s ease" }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 20 }}>
              {Object.entries(MODEL_METRICS).map(([name, m]) => (
                <GlowCard key={name} active={selectedModel === name} accent="#00f5c4" onClick={() => setSelectedModel(name)}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: selectedModel === name ? "#00f5c4" : "#fff" }}>{name}</div>
                    {selectedModel === name && <span style={{ fontSize: 9, padding: "2px 8px", background: "rgba(0,245,196,0.15)", color: "#00f5c4", borderRadius: 4, fontWeight: 700 }}>ACTIVE</span>}
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 12 }}>
                    {[["RMSE", m.rmse], ["MAE", m.mae], ["R²", m.r2], ["MAPE", m.mape + "%"]].map(([k, v]) => (
                      <div key={k}><div style={{ fontSize: 10, color: "rgba(255,255,255,0.4)" }}>{k}</div><div style={{ fontSize: 16, fontWeight: 700 }}>{v}</div></div>
                    ))}
                  </div>
                  <div style={{ height: 4, background: "rgba(255,255,255,0.08)", borderRadius: 2, overflow: "hidden", marginBottom: 4 }}>
                    <div style={{ height: "100%", width: `${m.accuracy}%`, background: selectedModel === name ? "#00f5c4" : "rgba(255,255,255,0.2)", borderRadius: 2 }} />
                  </div>
                  <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)" }}>Accuracy: <strong style={{ color: selectedModel === name ? "#00f5c4" : "#fff" }}>{m.accuracy}%</strong></div>
                </GlowCard>
              ))}
            </div>

            <GlowCard style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 20 }}>Model Comparison — Actual vs Predicted (Last 12 Months)</div>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={modelComparison} margin={{ left: 10, right: 10, top: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="month" tick={{ fontSize: 10, fill: "rgba(255,255,255,0.3)" }} tickLine={false} interval={2} />
                  <YAxis tick={{ fontSize: 10, fill: "rgba(255,255,255,0.3)" }} tickLine={false} axisLine={false} />
                  <Tooltip content={<CustomTooltip unit={cfg.unit} />} />
                  <Legend wrapperStyle={{ fontSize: 11, color: "rgba(255,255,255,0.6)" }} />
                  <Line type="monotone" dataKey="actual" stroke="#ffffff" strokeWidth={2.5} dot={false} name="Actual" />
                  <Line type="monotone" dataKey="arima" stroke="#ff6b35" strokeWidth={1.5} strokeDasharray="4 2" dot={false} name="ARIMA" />
                  <Line type="monotone" dataKey="prophet" stroke="#facc15" strokeWidth={1.5} strokeDasharray="4 2" dot={false} name="Prophet" />
                  <Line type="monotone" dataKey="xgboost" stroke="#7c83fd" strokeWidth={1.5} strokeDasharray="4 2" dot={false} name="XGBoost" />
                  <Line type="monotone" dataKey="lstm" stroke="#00f5c4" strokeWidth={2} dot={false} name="LSTM" />
                </LineChart>
              </ResponsiveContainer>
            </GlowCard>

            <GlowCard>
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 16 }}>Feature Importance — {selectedModel}</div>
              {[["Historical Trend", 87], ["Seasonal Patterns", 76], ["Moving Average", 68], ["Volume Indicators", 52], ["Lag Features", 44], ["External Signals", 31]].map(([f, v]) => (
                <div key={f} style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
                  <div style={{ width: 140, fontSize: 12, color: "rgba(255,255,255,0.7)" }}>{f}</div>
                  <div style={{ flex: 1, height: 6, background: "rgba(255,255,255,0.06)", borderRadius: 3, overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${v}%`, background: `linear-gradient(90deg, ${cfg.color}60, ${cfg.color})`, borderRadius: 3 }} />
                  </div>
                  <div style={{ width: 36, fontSize: 12, fontWeight: 700, color: cfg.color, textAlign: "right" }}>{v}%</div>
                </div>
              ))}
            </GlowCard>
          </div>
        )}

        {/* SCENARIOS */}
        {activeTab === "scenarios" && (
          <div style={{ animation: "fadeIn 0.4s ease", display: "grid", gridTemplateColumns: "380px 1fr", gap: 16 }}>
            <div>
              <GlowCard accent="#7c83fd" style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>⟡ Scenario Simulator</div>
                <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", marginBottom: 20 }}>Adjust levers to simulate future business conditions</div>
                {[
                  { key: "budget", label: "Marketing Budget", icon: "📣", low: "Cut 50%", high: "Double" },
                  { key: "price", label: "Product Price", icon: "💰", low: "Reduce 30%", high: "Increase 30%" },
                  { key: "growth", label: "Market Growth Rate", icon: "🌍", low: "Contraction", high: "Boom" },
                  { key: "demand", label: "Demand Signal", icon: "📊", low: "Low Demand", high: "High Demand" },
                ].map(s => (
                  <div key={s.key} style={{ marginBottom: 20 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                      <div style={{ fontSize: 12, fontWeight: 500 }}>{s.icon} {s.label}</div>
                      <div style={{ fontSize: 11, color: "#7c83fd", fontWeight: 700 }}>{scenario[s.key]}%</div>
                    </div>
                    <input type="range" min="0" max="100" value={scenario[s.key]} onChange={e => setScenario(p => ({ ...p, [s.key]: parseInt(e.target.value) }))} />
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: "rgba(255,255,255,0.3)", marginTop: 3 }}>
                      <span>{s.low}</span><span>{s.high}</span>
                    </div>
                  </div>
                ))}
                <button onClick={() => setScenario({ budget: 50, price: 50, growth: 50, demand: 50 })} style={{ width: "100%", padding: "10px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, color: "rgba(255,255,255,0.6)", cursor: "pointer", fontSize: 12, fontFamily: "inherit" }}>Reset to Baseline</button>
              </GlowCard>
              <GlowCard>
                <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 12 }}>Scenario Impact Preview</div>
                {[
                  { label: "Optimistic", val: `${(forecast[11]?.optimistic || 0).toFixed(1)}${cfg.unit}`, color: "#00f5c4" },
                  { label: "Realistic", val: `${(forecast[11]?.realistic || 0).toFixed(1)}${cfg.unit}`, color: "#7c83fd" },
                  { label: "Pessimistic", val: `${(forecast[11]?.pessimistic || 0).toFixed(1)}${cfg.unit}`, color: "#ff6b35" },
                ].map(s => (
                  <div key={s.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                    <div style={{ fontSize: 12, color: "rgba(255,255,255,0.6)" }}>{s.label}</div>
                    <div style={{ fontSize: 18, fontWeight: 700, color: s.color, fontFamily: "monospace" }}>{s.val}</div>
                  </div>
                ))}
              </GlowCard>
            </div>

            <GlowCard accent="#7c83fd">
              <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>Scenario Forecast — Live Update</div>
              <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", marginBottom: 20 }}>Real-time projection based on selected parameters</div>
              <ResponsiveContainer width="100%" height={380}>
                <AreaChart data={forecast} margin={{ left: 10, right: 20, top: 10 }}>
                  <defs>
                    <linearGradient id="og2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#00f5c4" stopOpacity={0.25} /><stop offset="100%" stopColor="#00f5c4" stopOpacity={0} /></linearGradient>
                    <linearGradient id="rg2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#7c83fd" stopOpacity={0.2} /><stop offset="100%" stopColor="#7c83fd" stopOpacity={0} /></linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="month" tick={{ fontSize: 10, fill: "rgba(255,255,255,0.3)" }} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: "rgba(255,255,255,0.3)" }} tickLine={false} axisLine={false} />
                  <Tooltip content={<CustomTooltip unit={cfg.unit} />} />
                  <Area type="monotone" dataKey="optimistic" stroke="#00f5c4" strokeWidth={2} fill="url(#og2)" name="Optimistic" dot={false} />
                  <Area type="monotone" dataKey="realistic" stroke="#7c83fd" strokeWidth={2.5} fill="url(#rg2)" name="Realistic" dot={false} />
                  <Area type="monotone" dataKey="pessimistic" stroke="#ff6b35" strokeWidth={1.5} fill="none" strokeDasharray="4 3" name="Pessimistic" dot={false} />
                  <Legend wrapperStyle={{ fontSize: 11, color: "rgba(255,255,255,0.6)" }} />
                </AreaChart>
              </ResponsiveContainer>
              <div style={{ marginTop: 12, display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
                {[
                  { label: "Budget Impact", val: `${scenario.budget > 50 ? "+" : ""}${((scenario.budget - 50) * 0.3).toFixed(1)}%`, color: scenario.budget >= 50 ? "#00f5c4" : "#ff6b35" },
                  { label: "Price Sensitivity", val: `${((scenario.price - 50) * -0.1).toFixed(1)}%`, color: scenario.price <= 50 ? "#00f5c4" : "#ff6b35" },
                  { label: "Market Effect", val: `${scenario.growth > 50 ? "+" : ""}${((scenario.growth - 50) * 0.2).toFixed(1)}%`, color: scenario.growth >= 50 ? "#00f5c4" : "#ff6b35" },
                ].map(k => (
                  <div key={k.label} style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 8, padding: "10px", textAlign: "center" }}>
                    <div style={{ fontSize: 10, color: "rgba(255,255,255,0.4)", marginBottom: 4 }}>{k.label}</div>
                    <div style={{ fontSize: 20, fontWeight: 700, color: k.color, fontFamily: "monospace" }}>{k.val}</div>
                  </div>
                ))}
              </div>
            </GlowCard>
          </div>
        )}

        {/* AI INSIGHTS */}
        {activeTab === "insights" && (
          <div style={{ animation: "fadeIn 0.4s ease", display: "grid", gridTemplateColumns: "1fr 380px", gap: 16 }}>
            <div>
              <GlowCard accent="#7c83fd" style={{ marginBottom: 16 }}>
                <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 12 }}>
                  <span style={{ fontSize: 11, color: "#7c83fd", fontWeight: 600, letterSpacing: 1, textTransform: "uppercase" }}>✦ AI Analyst</span>
                  <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#7c83fd", animation: "glow 2s infinite" }} />
                </div>
                <div style={{ fontSize: 22, marginBottom: 12 }}>{AI_INSIGHTS[currentInsight].icon}</div>
                <div style={{ fontSize: 15, lineHeight: 1.6, color: "rgba(255,255,255,0.9)", marginBottom: 16, minHeight: 50 }}>
                  <TypewriterText key={currentInsight} text={AI_INSIGHTS[currentInsight].text} />
                </div>
                <div style={{ padding: "10px 14px", background: "rgba(0,245,196,0.06)", border: "1px solid rgba(0,245,196,0.15)", borderRadius: 8, marginBottom: 12 }}>
                  <div style={{ fontSize: 10, color: "#00f5c4", textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 }}>Recommended Action</div>
                  <div style={{ fontSize: 13, color: "rgba(255,255,255,0.8)" }}>{AI_INSIGHTS[currentInsight].action}</div>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <PriorityBadge priority={AI_INSIGHTS[currentInsight].priority} />
                  <div style={{ fontSize: 12, color: "rgba(255,255,255,0.5)" }}>Confidence: <strong style={{ color: "#00f5c4" }}>{AI_INSIGHTS[currentInsight].confidence}%</strong></div>
                </div>
              </GlowCard>

              {AI_INSIGHTS.map((ins, i) => (
                <div key={ins.id} onClick={() => setCurrentInsight(i)} style={{ background: "rgba(255,255,255,0.02)", border: `1px solid ${i === currentInsight ? "rgba(0,245,196,0.3)" : "rgba(255,255,255,0.06)"}`, borderRadius: 12, padding: "14px 16px", transition: "all 0.3s", cursor: "pointer", marginBottom: 8 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 6 }}>
                    <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                      <span style={{ fontSize: 18 }}>{ins.icon}</span>
                      <span style={{ fontSize: 12, fontWeight: 500, color: "rgba(255,255,255,0.8)" }}>{ins.type.charAt(0).toUpperCase() + ins.type.slice(1)} Insight</span>
                    </div>
                    <PriorityBadge priority={ins.priority} />
                  </div>
                  <div style={{ fontSize: 12, color: "rgba(255,255,255,0.5)", lineHeight: 1.5 }}>{ins.text.slice(0, 100)}...</div>
                </div>
              ))}

              <GlowCard style={{ marginTop: 16 }}>
                <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 16 }}>🧠 Smart Recommendations</div>
                {RECOMMENDATIONS.map((r, i) => (
                  <div key={i} style={{ display: "flex", gap: 12, padding: "12px", background: "rgba(255,255,255,0.02)", borderRadius: 10, border: "1px solid rgba(255,255,255,0.05)", marginBottom: 8 }}>
                    <div style={{ fontSize: 22 }}>{r.icon}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 4 }}>
                        <span style={{ fontSize: 10, fontWeight: 700, padding: "1px 6px", borderRadius: 3, background: r.impact === "HIGH" ? "rgba(255,100,50,0.15)" : r.impact === "MEDIUM" ? "rgba(250,204,21,0.15)" : "rgba(74,222,128,0.15)", color: r.impact === "HIGH" ? "#ff6b35" : r.impact === "MEDIUM" ? "#facc15" : "#4ade80" }}>{r.impact}</span>
                        <span style={{ fontSize: 10, color: "rgba(255,255,255,0.4)" }}>{r.category}</span>
                      </div>
                      <div style={{ fontSize: 12, color: "rgba(255,255,255,0.7)", lineHeight: 1.4 }}>{r.text}</div>
                    </div>
                  </div>
                ))}
              </GlowCard>
            </div>

            {/* AI CHAT */}
            <GlowCard accent="#00f5c4" style={{ height: "fit-content", position: "sticky", top: 80 }}>
              <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 16 }}>
                <div style={{ width: 32, height: 32, background: "linear-gradient(135deg, #00f5c4, #7c83fd)", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14 }}>◈</div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>AI Analytics Assistant</div>
                  <div style={{ fontSize: 10, color: "#00f5c4" }}>● Online</div>
                </div>
              </div>
              <div style={{ height: 300, overflowY: "auto", marginBottom: 14, display: "flex", flexDirection: "column", gap: 8 }}>
                {chatHistory.map((m, i) => (
                  <div key={i} style={{ display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start" }}>
                    <div style={{ maxWidth: "88%", padding: "10px 14px", borderRadius: m.role === "user" ? "14px 14px 4px 14px" : "4px 14px 14px 14px", background: m.role === "user" ? "rgba(0,245,196,0.12)" : "rgba(255,255,255,0.04)", border: `1px solid ${m.role === "user" ? "rgba(0,245,196,0.2)" : "rgba(255,255,255,0.06)"}`, fontSize: 12, lineHeight: 1.5, color: "rgba(255,255,255,0.85)", animation: "fadeIn 0.3s ease" }}>
                      {m.text}
                    </div>
                  </div>
                ))}
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <input className="ci" value={chatInput} onChange={e => setChatInput(e.target.value)} onKeyDown={e => e.key === "Enter" && handleChat()} placeholder="Ask about forecasts, trends..." style={{ flex: 1 }} />
                <button onClick={handleChat} style={{ padding: "10px 16px", background: "rgba(0,245,196,0.15)", border: "1px solid rgba(0,245,196,0.3)", color: "#00f5c4", borderRadius: 8, cursor: "pointer", fontSize: 16 }}>↗</button>
              </div>
              <div style={{ marginTop: 10, display: "flex", flexWrap: "wrap", gap: 6 }}>
                {["Next quarter revenue", "Anomaly summary", "Best model", "2025 forecast"].map(q => (
                  <button key={q} onClick={() => setChatInput(q)} style={{ fontSize: 10, padding: "4px 10px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 20, color: "rgba(255,255,255,0.5)", cursor: "pointer", fontFamily: "inherit" }}>{q}</button>
                ))}
              </div>
            </GlowCard>
          </div>
        )}

        {/* ANOMALIES */}
        {activeTab === "anomalies" && (
          <div style={{ animation: "fadeIn 0.4s ease" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 20 }}>
              {[{ label: "Anomalies Detected", val: "2", color: "#ff4d4d", icon: "⚠️" }, { label: "Avg Anomaly Score", val: "73.4", color: "#facc15", icon: "📊" }, { label: "Risk Level", val: "MODERATE", color: "#ff9500", icon: "🛡️" }].map((k, i) => (
                <div key={i} style={{ background: "rgba(255,255,255,0.03)", border: `1px solid ${k.color}20`, borderRadius: 12, padding: "1.25rem" }}>
                  <div style={{ fontSize: 22, marginBottom: 8 }}>{k.icon}</div>
                  <div style={{ fontSize: 10, color: "rgba(255,255,255,0.4)", textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 }}>{k.label}</div>
                  <div style={{ fontSize: 26, fontWeight: 700, color: k.color, fontFamily: "monospace" }}>{k.val}</div>
                </div>
              ))}
            </div>

            <GlowCard accent="#ff4d4d" style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>Anomaly Detection Map</div>
              <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", marginBottom: 20 }}>Anomalous data points highlighted with reference lines</div>
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={historical} margin={{ left: 10, right: 10, top: 20 }}>
                  <defs>
                    <linearGradient id="aag" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={cfg.color} stopOpacity={0.2} /><stop offset="95%" stopColor={cfg.color} stopOpacity={0} /></linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="month" tick={{ fontSize: 10, fill: "rgba(255,255,255,0.3)" }} tickLine={false} interval={4} />
                  <YAxis tick={{ fontSize: 10, fill: "rgba(255,255,255,0.3)" }} tickLine={false} axisLine={false} />
                  <Tooltip content={<CustomTooltip unit={cfg.unit} />} />
                  {anomalies.map((a, i) => <ReferenceLine key={i} x={a.month} stroke="#ff4d4d" strokeWidth={2} strokeDasharray="4 2" label={{ value: "⚠ ANOMALY", fill: "#ff4d4d", fontSize: 9, position: "top" }} />)}
                  <Area type="monotone" dataKey="actual" stroke={cfg.color} strokeWidth={2} fill="url(#aag)" name="Actual" dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            </GlowCard>

            {anomalies.map((a, i) => (
              <GlowCard key={i} accent="#ff4d4d" style={{ marginBottom: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
                    <div style={{ width: 48, height: 48, borderRadius: 12, background: "rgba(255,77,77,0.15)", border: "1px solid rgba(255,77,77,0.3)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, flexShrink: 0 }}>⚠️</div>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>Anomaly Detected — {a.month}</div>
                      <div style={{ fontSize: 12, color: "rgba(255,255,255,0.6)", lineHeight: 1.5, maxWidth: 560 }}>
                        {i === 0 ? "Revenue spike of approximately 15% above baseline detected. Likely corresponds to a promotional campaign overlap and market demand surge in the post-recovery period." : "Secondary anomaly: +12% deviation from forecasted values. Suggests external market catalyst — possibly supply chain normalization or seasonal inventory correction."}
                      </div>
                      <div style={{ marginTop: 10, display: "flex", gap: 8, flexWrap: "wrap" }}>
                        <span style={{ fontSize: 11, padding: "3px 10px", background: "rgba(255,77,77,0.1)", color: "#ff4d4d", borderRadius: 6, border: "1px solid rgba(255,77,77,0.25)" }}>Score: {i === 0 ? "78.4" : "67.1"}</span>
                        <span style={{ fontSize: 11, padding: "3px 10px", background: "rgba(250,204,21,0.1)", color: "#facc15", borderRadius: 6, border: "1px solid rgba(250,204,21,0.25)" }}>Positive Spike</span>
                        <span style={{ fontSize: 11, padding: "3px 10px", background: "rgba(0,245,196,0.1)", color: "#00f5c4", borderRadius: 6, border: "1px solid rgba(0,245,196,0.25)" }}>Impact: MEDIUM</span>
                      </div>
                    </div>
                  </div>
                  <div style={{ textAlign: "right", flexShrink: 0 }}>
                    <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)" }}>Actual</div>
                    <div style={{ fontSize: 22, fontWeight: 700, color: "#ff4d4d", fontFamily: "monospace" }}>{a.actual.toFixed(1)}{cfg.unit}</div>
                  </div>
                </div>
              </GlowCard>
            ))}
          </div>
        )}
      </div>

      {/* VOICE PANEL */}
      {showVoice && (
        <div style={{ position: "fixed", bottom: 20, right: 20, width: 300, background: "rgba(10,10,20,0.97)", border: "1px solid rgba(124,131,253,0.4)", borderRadius: 16, padding: "1.5rem", backdropFilter: "blur(20px)", zIndex: 1000, animation: "slideIn 0.3s ease" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: "#7c83fd" }}>🎙 Voice Commands</div>
            <button onClick={() => setShowVoice(false)} style={{ background: "none", border: "none", color: "rgba(255,255,255,0.4)", cursor: "pointer", fontSize: 20, lineHeight: 1 }}>×</button>
          </div>
          <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", marginBottom: 10 }}>Click a command to execute:</div>
          {["Predict next quarter revenue", "Show yearly demand forecast", "Compare ARIMA and LSTM", "Detect anomalies in dataset"].map((c, i) => (
            <div key={i} onClick={() => { setChatInput(c); setShowVoice(false); setActiveTab("insights"); }} style={{ padding: "8px 12px", background: "rgba(124,131,253,0.06)", border: "1px solid rgba(124,131,253,0.15)", borderRadius: 8, marginBottom: 6, fontSize: 12, color: "rgba(255,255,255,0.7)", cursor: "pointer" }}>"{c}"</div>
          ))}
          <div style={{ marginTop: 14, display: "flex", alignItems: "center", gap: 8, padding: "10px", background: "rgba(124,131,253,0.08)", borderRadius: 10 }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#7c83fd", animation: "glow 1.5s infinite" }} />
            <span style={{ fontSize: 11, color: "#7c83fd" }}>Listening for commands...</span>
          </div>
        </div>
      )}

      {/* FOOTER */}
      <div style={{ borderTop: "1px solid rgba(255,255,255,0.04)", padding: "1rem 2rem", display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "1rem" }}>
        <div style={{ fontSize: 11, color: "rgba(255,255,255,0.2)" }}>NEXUS Analytics Platform v2.4.1 — Enterprise AI Intelligence Suite</div>
        <div style={{ display: "flex", gap: 16, fontSize: 11, color: "rgba(255,255,255,0.3)" }}>
          <span>Model: <strong style={{ color: "#00f5c4" }}>{selectedModel}</strong></span>
          <span>Industry: <strong style={{ color: "#7c83fd" }}>{cfg.label}</strong></span>
          <span>Quality: <strong style={{ color: "#4ade80" }}>98.2%</strong></span>
        </div>
      </div>
    </div>
  );
}
