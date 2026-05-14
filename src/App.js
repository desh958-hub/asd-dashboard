import { useState, useEffect, useRef } from "react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ReferenceLine, ResponsiveContainer
} from "recharts";

const P = {
  navy: "#0D1B2A", navyMid: "#1B2F45", blue: "#1B5296",
  blueLight: "#2E75B6", accent: "#00C2DE",
  green: "#1A936F", greenLight: "#D4F5E9",
  orange: "#E07B39", orangeLight: "#FFF0E6",
  red: "#C0392B", redLight: "#FDECEA",
  yellow: "#F6C90E", yellowLight: "#FFFBEA",
  white: "#FFFFFF", offWhite: "#F0F4F8",
  grey: "#64748B", greyLight: "#E2E8F0",
  greyMid: "#94A3B8",
};

/* ── Animated counter ───────────────────────────────────── */
function AnimNum({ value, fmt = "num", dur = 500 }) {
  const [disp, setDisp] = useState(value);
  const prev = useRef(value);
  useEffect(() => {
    const start = prev.current, end = value, t0 = performance.now();
    const tick = (now) => {
      const p = Math.min((now - t0) / dur, 1);
      const e = 1 - Math.pow(1 - p, 3);
      setDisp(start + (end - start) * e);
      if (p < 1) requestAnimationFrame(tick);
      else prev.current = end;
    };
    requestAnimationFrame(tick);
  }, [value, dur]);
  if (fmt === "pct") return <>{(disp * 100).toFixed(1)}%</>;
  if (fmt === "cur") return <>${Math.abs(disp).toLocaleString("en-AU", { maximumFractionDigits: 0 })}</>;
  if (fmt === "rate") return <>{disp.toFixed(4)}</>;
  return <>{disp.toFixed(2)}</>;
}

/* ── Margin gauge ───────────────────────────────────────── */
function Gauge({ value }) {
  const angle = Math.max(-90, Math.min(90, ((Math.max(-0.1, Math.min(0.2, value)) + 0.1) / 0.3) * 180 - 90));
  const col = value < 0 ? P.red : value < 0.05 ? P.orange : value < 0.08 ? P.yellow : P.green;
  const label = value < 0 ? "LOSS" : value < 0.05 ? "TIGHT" : value < 0.08 ? "OKAY" : "HEALTHY";
  const r = 68, cx = 88, cy = 82;
  const arc = (s, e) => {
    const toR = d => (d - 90) * Math.PI / 180;
    return `M${cx + r * Math.cos(toR(s))} ${cy + r * Math.sin(toR(s))} A${r} ${r} 0 0 1 ${cx + r * Math.cos(toR(e))} ${cy + r * Math.sin(toR(e))}`;
  };
  const nx = cx + (r - 10) * Math.cos((angle - 90) * Math.PI / 180);
  const ny = cy + (r - 10) * Math.sin((angle - 90) * Math.PI / 180);
  return (
    <svg width="176" height="96" viewBox="0 0 176 96">
      {[[0,60,P.red],[60,100,P.orange],[100,130,P.yellow],[130,180,P.green]].map(([s,e,c],i) => (
        <path key={i} d={arc(s,e)} fill="none" stroke={c} strokeWidth="10" strokeLinecap="round" opacity="0.25"/>
      ))}
      <line x1={cx} y1={cy} x2={nx} y2={ny} stroke={col} strokeWidth="3" strokeLinecap="round"
        style={{transition:"all 0.5s cubic-bezier(.34,1.56,.64,1)"}}/>
      <circle cx={cx} cy={cy} r="5" fill={col}/>
      <text x={cx} y={cy+18} textAnchor="middle" fill={col} fontSize="11" fontWeight="700" fontFamily="DM Sans">{label}</text>
    </svg>
  );
}

/* ── Slider ─────────────────────────────────────────────── */
function Slider({ label, value, min, max, step, onChange, fmt, icon }) {
  const pct = ((value - min) / (max - min)) * 100;
  const display = fmt === "pct" ? `${(value*100).toFixed(0)}%` : fmt === "rate" ? value.toFixed(4) : value.toLocaleString();
  return (
    <div style={{marginBottom:14}}>
      <div style={{display:"flex",justifyContent:"space-between",marginBottom:5}}>
        <span style={{fontSize:12,color:P.grey}}>{icon} {label}</span>
        <span style={{fontSize:13,fontWeight:700,color:P.accent,fontFamily:"DM Mono, monospace"}}>{display}</span>
      </div>
      <div style={{position:"relative",height:6,background:P.greyLight,borderRadius:3}}>
        <div style={{position:"absolute",left:0,width:`${pct}%`,height:"100%",background:`linear-gradient(90deg,${P.blue},${P.accent})`,borderRadius:3,transition:"width 0.1s"}}/>
        <input type="range" min={min} max={max} step={step} value={value}
          onChange={e=>onChange(parseFloat(e.target.value))}
          style={{position:"absolute",inset:0,width:"100%",opacity:0,cursor:"pointer",height:6}}/>
      </div>
    </div>
  );
}

/* ── KPI card ───────────────────────────────────────────── */
function KPI({ label, value, fmt, col, bg, sub, icon }) {
  return (
    <div style={{background:bg,borderRadius:12,padding:"14px 18px",border:`1px solid ${col}22`,flex:1,minWidth:0}}>
      <div style={{fontSize:11,color:P.grey,marginBottom:4,letterSpacing:"0.05em",textTransform:"uppercase"}}>{icon} {label}</div>
      <div style={{fontSize:24,fontWeight:800,color:col,fontFamily:"DM Mono, monospace",lineHeight:1.1}}>
        <AnimNum value={value} fmt={fmt}/>
      </div>
      {sub && <div style={{fontSize:11,color:P.grey,marginTop:4}}>{sub}</div>}
    </div>
  );
}

/* ── Custom tooltip ─────────────────────────────────────── */
function FXTip({ active, payload, label }) {
  if (!active||!payload?.length) return null;
  const m = payload[0]?.value;
  const col = m<0?P.red:m<0.05?P.orange:P.green;
  return (
    <div style={{background:P.navy,border:`1px solid ${P.accent}44`,borderRadius:8,padding:"8px 12px",fontFamily:"DM Mono, monospace"}}>
      <div style={{color:P.grey,fontSize:11}}>AUD/USD {label}</div>
      <div style={{color:col,fontSize:15,fontWeight:700}}>{(m*100).toFixed(1)}% margin</div>
    </div>
  );
}

/* ── Bar row ────────────────────────────────────────────── */
function BarRow({ name, margin, sub, rank }) {
  const col = margin>0.09?P.green:margin>0.07?P.orange:P.red;
  return (
    <div style={{marginBottom:12}}>
      <div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}>
        <span style={{fontSize:13,fontWeight:600,color:P.navy,display:"flex",alignItems:"center",gap:6}}>
          {rank && <span style={{background:P.navy,color:"white",borderRadius:4,padding:"1px 6px",fontSize:10,fontFamily:"DM Mono, monospace"}}>#{rank}</span>}
          {name}
        </span>
        <span style={{fontSize:12,fontFamily:"DM Mono, monospace",fontWeight:700,color:col}}>{(margin*100).toFixed(1)}%</span>
      </div>
      <div style={{height:7,background:P.greyLight,borderRadius:4,overflow:"hidden"}}>
        <div style={{width:`${(margin/0.15)*100}%`,height:"100%",borderRadius:4,background:col,transition:"width 0.5s ease"}}/>
      </div>
      {sub && <div style={{fontSize:11,color:P.grey,marginTop:2}}>{sub}</div>}
    </div>
  );
}

/* ── Insight box ────────────────────────────────────────── */
function Insight({ text, col, bg }) {
  return (
    <div style={{background:bg,borderRadius:10,padding:"10px 14px",marginTop:12,borderLeft:`3px solid ${col}`}}>
      <div style={{fontSize:11,color:P.navy,fontWeight:700,marginBottom:3}}>💡 Key insight</div>
      <div style={{fontSize:11,color:P.grey,lineHeight:1.6}}>{text}</div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════
   MAIN APP
══════════════════════════════════════════════════════════ */
export default function App() {
  const [tab, setTab] = useState(0);
  const [qty,      setQty]      = useState(500);
  const [millUSD,  setMillUSD]  = useState(490);
  const [spot,     setSpot]     = useState(0.630);
  const [hedge,    setHedge]    = useState(0.625);
  const [freight,  setFreight]  = useState(95);
  const [duty,     setDuty]     = useState(0.00);
  const [acrs,     setAcrs]     = useState(25);
  const [sell,     setSell]     = useState(980);

  const other = 15;
  const landed  = millUSD/spot   + freight + (millUSD/spot)*duty   + acrs + other;
  const landedH = millUSD/hedge  + freight + (millUSD/hedge)*duty  + acrs + other;
  const gm      = (sell - landed)  / sell;
  const gmH     = (sell - landedH) / sell;
  const profit  = (sell - landed)  * qty;
  const profitH = (sell - landedH) * qty;
  const fxImpact = profitH - profit;
  const beRate   = millUSD / (sell - freight - acrs - other);
  const cost1c   = Math.abs((millUSD/spot - millUSD/(spot+0.01)) * qty);

  const fxRates = [0.56,0.58,0.60,0.61,0.62,0.63,0.64,0.65,0.66,0.67,0.68,0.70];
  const fxData  = fxRates.map(r => ({
    rate: r.toFixed(2),
    margin: (sell - (millUSD/r + freight + (millUSD/r)*duty + acrs + other)) / sell,
    isToday: Math.abs(r - spot) < 0.005,
  }));

  const margCol = gm<0?P.red:gm<0.05?P.orange:gm<0.08?P.yellow:P.green;
  const margBg  = gm<0?P.redLight:gm<0.05?P.orangeLight:P.yellowLight;

  const tabs = ["📊 Deal Calculator","📈 Commercial Intelligence","⚠️ Sourcing Risk"];

  const segments = [
    {name:"Home Builders",    orders:42, vol:1050, margin:0.1139, profit:120750},
    {name:"Regional Builders",orders:28, vol:980,  margin:0.1025, profit:99960},
    {name:"Precasters",       orders:18, vol:2160, margin:0.0917, profit:190080},
    {name:"Service Centres",  orders:12, vol:3600, margin:0.0739, profit:244800},
    {name:"Infrastructure",   orders:4,  vol:3200, margin:0.0578, profit:166400},
  ];

  const products = [
    {name:"Fitments / Chairs",vol:50,  margin:0.1343,profit:7250},
    {name:"SL82 Mesh",        vol:280, margin:0.1127,profit:32200},
    {name:"SL72 Mesh",        vol:340, margin:0.1069,profit:36720},
    {name:"N12 Rebar",        vol:280, margin:0.0939,profit:25760},
    {name:"N20 Rebar",        vol:180, margin:0.0885,profit:15300},
    {name:"N16 Rebar",        vol:420, margin:0.0821,profit:32760},
  ];

  const states = [
    {code:"VIC",rev:497600,orders:48,margin:0.0967,label:"Core",    col:P.green,  bg:P.greenLight},
    {code:"NSW",rev:451200,orders:38,margin:0.0904,label:"Core",    col:P.green,  bg:P.greenLight},
    {code:"QLD",rev:267400,orders:22,margin:0.0864,label:"Growing", col:P.orange, bg:P.orangeLight},
    {code:"SA", rev:90725, orders:8, margin:0.0880,label:"Emerging",col:P.blue,   bg:"#EBF4FF"},
    {code:"WA", rev:71250, orders:5, margin:0.0821,label:"Emerging",col:P.blue,   bg:"#EBF4FF"},
  ];

  const countries = [
    {flag:"🇲🇾",name:"Malaysia",   prods:"Deformed rebar",      case_:"Case 655 — Securities LIVE Oct 2025",   duty:"Variable",       risk:"HIGH",     score:8},
    {flag:"🇻🇳",name:"Vietnam",    prods:"Deformed rebar",      case_:"Case 655 — Securities LIVE Oct 2025",   duty:"Variable",       risk:"HIGH",     score:9},
    {flag:"🇮🇩",name:"Indonesia",  prods:"Deformed rebar",      case_:"Case 655 — Securities LIVE Oct 2025",   duty:"Variable",       risk:"HIGH",     score:8},
    {flag:"🇨🇳",name:"China",      prods:"Hollow structural",   case_:"Case 685 — Measures IN PLACE Apr 2025", duty:"Fixed+variable", risk:"HIGH",     score:9},
    {flag:"🇹🇭",name:"Thailand",   prods:"Deformed rebar",      case_:"Case 655 — Securities LIVE Oct 2025",   duty:"Variable",       risk:"ELEVATED", score:7},
    {flag:"🇹🇼",name:"Taiwan",     prods:"Hollow structural",   case_:"Case 685 — Measures in place",          duty:"Fixed+variable", risk:"ELEVATED", score:6},
    {flag:"🇯🇵",name:"Japan",      prods:"Structural steel",    case_:"Long-term duties — renewed to 2029",    duty:"Long-standing",  risk:"MEDIUM",   score:5},
    {flag:"🇰🇷",name:"South Korea",prods:"Rebar, mesh — #1 AU", case_:"No current ADC case on rebar",          duty:"Standard only",  risk:"LOW",      score:3},
    {flag:"🇸🇬",name:"Singapore",  prods:"Reinforcing mesh",    case_:"No current ADC case",                   duty:"Standard only",  risk:"LOW",      score:2},
  ];

  const riskCfg = {
    HIGH:     {col:P.red,    bg:P.redLight,    label:"🔴 HIGH"},
    ELEVATED: {col:P.orange, bg:P.orangeLight, label:"🟠 ELEVATED"},
    MEDIUM:   {col:"#B7860B",bg:P.yellowLight, label:"🟡 MEDIUM"},
    LOW:      {col:P.green,  bg:P.greenLight,  label:"🟢 LOW"},
  };

  const card = {background:P.white,borderRadius:14,padding:"20px 22px",border:`1px solid ${P.greyLight}`,boxShadow:"0 1px 3px rgba(0,0,0,0.06)"};
  const sectionLabel = {fontSize:11,fontWeight:700,color:P.grey,textTransform:"uppercase",letterSpacing:"0.06em",marginBottom:14};

  return (
    <div style={{fontFamily:"DM Sans, sans-serif",background:P.offWhite,minHeight:"100vh"}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=DM+Mono:wght@400;500;700&display=swap');
        *{box-sizing:border-box;}
        input[type=range]{-webkit-appearance:none;appearance:none;background:transparent;}
        input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:16px;height:16px;border-radius:50%;background:${P.accent};cursor:pointer;border:2px solid white;box-shadow:0 0 6px ${P.accent}66;}
        ::-webkit-scrollbar{width:5px;}::-webkit-scrollbar-thumb{background:${P.greyLight};border-radius:3px;}
      `}</style>

      {/* ── Header ── */}
      <div style={{background:P.navy}}>
        <div style={{maxWidth:1280,margin:"0 auto",padding:"0 32px"}}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",paddingTop:18,paddingBottom:14}}>
            <div style={{display:"flex",alignItems:"center",gap:12}}>
              <div style={{width:34,height:34,background:P.accent,borderRadius:8,display:"flex",alignItems:"center",justifyContent:"center",fontSize:17}}>⚙️</div>
              <div>
                <div style={{fontSize:18,fontWeight:800,color:P.white,letterSpacing:"-0.02em"}}>AUSSIE STEEL DIRECT</div>
                <div style={{fontSize:11,color:P.accent,fontFamily:"DM Mono, monospace"}}>Commercial Intelligence · Built by Sudesha Sree</div>
              </div>
            </div>
            <div style={{fontSize:11,color:"#4A6B8A",fontFamily:"DM Mono, monospace"}}>POC · May 2026</div>
          </div>
          <div style={{display:"flex",gap:4}}>
            {tabs.map((t,i)=>(
              <button key={i} onClick={()=>setTab(i)} style={{
                padding:"9px 18px",fontSize:13,fontWeight:600,fontFamily:"DM Sans, sans-serif",
                cursor:"pointer",border:"none",borderRadius:"8px 8px 0 0",
                background:tab===i?P.offWhite:"transparent",
                color:tab===i?P.navy:"#4A6B8A",transition:"all 0.15s",
              }}>{t}</button>
            ))}
          </div>
        </div>
      </div>

      <div style={{maxWidth:1280,margin:"0 auto",padding:"26px 32px"}}>

        {/* ══ TAB 0: DEAL CALCULATOR ══ */}
        {tab===0 && (
          <div style={{display:"grid",gridTemplateColumns:"300px 1fr",gap:22}}>
            {/* Inputs */}
            <div style={{...card}}>
              <div style={sectionLabel}>Deal inputs <span style={{fontWeight:400,textTransform:"none",letterSpacing:0,color:P.greyMid}}>— drag sliders</span></div>
              <Slider label="Order size (tonnes)"       value={qty}     min={10}   max={2000}  step={10}    onChange={setQty}     icon="📦"/>
              <Slider label="Mill price (USD/tonne)"    value={millUSD} min={380}  max={650}   step={5}     onChange={setMillUSD} icon="🏭"/>
              <Slider label="AUD/USD spot rate"         value={spot}    min={0.54} max={0.78}  step={0.001} onChange={setSpot}    fmt="rate" icon="💱"/>
              <Slider label="Forward hedge rate"        value={hedge}   min={0.54} max={0.78}  step={0.001} onChange={setHedge}   fmt="rate" icon="🔒"/>
              <Slider label="Freight (AUD/tonne)"       value={freight} min={60}   max={160}   step={5}     onChange={setFreight} icon="🚢"/>
              <Slider label="Customs duty"              value={duty}    min={0}    max={0.15}  step={0.01}  onChange={setDuty}    fmt="pct" icon="🛃"/>
              <Slider label="ACRS & docs (AUD/tonne)"   value={acrs}    min={10}   max={60}    step={5}     onChange={setAcrs}    icon="📋"/>
              <Slider label="Client sell price (AUD/t)" value={sell}    min={700}  max={1300}  step={10}    onChange={setSell}    icon="💰"/>
            </div>

            {/* Results */}
            <div style={{display:"flex",flexDirection:"column",gap:18}}>
              {/* Top KPIs */}
              <div style={{display:"flex",gap:14}}>
                {/* Gauge */}
                <div style={{...card,minWidth:190,display:"flex",flexDirection:"column",alignItems:"center",background:margBg,border:`1px solid ${margCol}33`}}>
                  <div style={{fontSize:11,color:P.grey,textTransform:"uppercase",letterSpacing:"0.05em",marginBottom:6}}>Gross margin</div>
                  <Gauge value={gm}/>
                  <div style={{fontSize:34,fontWeight:800,color:margCol,fontFamily:"DM Mono, monospace",lineHeight:1,marginTop:4}}>
                    <AnimNum value={gm} fmt="pct"/>
                  </div>
                  <div style={{fontSize:11,color:P.grey,marginTop:6,textAlign:"center"}}>
                    {gm>=0.08?"✅ Target achieved":gm>=0.05?"⚠️ Below 8% target":"🚨 Margin at risk"}
                  </div>
                </div>

                <div style={{display:"flex",flexDirection:"column",gap:12,flex:1}}>
                  <KPI label="Total deal profit" value={profit} fmt="cur" col={P.blue} bg={P.white} sub={`${qty.toLocaleString()} tonnes at spot rate`} icon="💵"/>
                  <KPI label="Landed cost (AUD/tonne)" value={landed} fmt="num" col={P.grey} bg={P.white} sub="Break-even sell price" icon="📍"/>
                  <KPI label="Cost of 1¢ AUD drop" value={cost1c} fmt="cur" col={P.orange} bg={P.orangeLight} sub="Every cent the AUD falls costs..." icon="⚠️"/>
                </div>
              </div>

              {/* Hedge comparison */}
              <div style={{...card}}>
                <div style={sectionLabel}>Spot vs hedge comparison</div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10}}>
                  {[
                    {label:"Spot rate profit",  val:profit,   col:P.blue},
                    {label:"Hedge rate profit",  val:profitH,  col:P.blueLight},
                    {label:"FX impact",          val:fxImpact, col:fxImpact<0?P.red:P.green},
                  ].map((x,i)=>(
                    <div key={i} style={{textAlign:"center",padding:12,background:P.offWhite,borderRadius:10}}>
                      <div style={{fontSize:10,color:P.grey,marginBottom:4}}>{x.label}</div>
                      <div style={{fontSize:18,fontWeight:700,color:x.col,fontFamily:"DM Mono, monospace"}}>
                        <AnimNum value={x.val} fmt="cur"/>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* FX Chart */}
              <div style={{...card}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
                  <div style={sectionLabel}>Margin % if AUD/USD moves</div>
                  <div style={{fontSize:11,color:P.grey}}>
                    Break-even rate: <span style={{fontFamily:"DM Mono, monospace",color:P.red}}>{beRate.toFixed(4)}</span>
                  </div>
                </div>
                <ResponsiveContainer width="100%" height={170}>
                  <LineChart data={fxData} margin={{top:5,right:10,left:-10,bottom:5}}>
                    <CartesianGrid strokeDasharray="3 3" stroke={P.greyLight}/>
                    <XAxis dataKey="rate" tick={{fontSize:11,fontFamily:"DM Mono, monospace",fill:P.grey}}/>
                    <YAxis tickFormatter={v=>`${(v*100).toFixed(0)}%`} tick={{fontSize:11,fontFamily:"DM Mono, monospace",fill:P.grey}}/>
                    <Tooltip content={<FXTip/>}/>
                    <ReferenceLine y={0}    stroke={P.red}   strokeDasharray="4 4" strokeWidth={2} label={{value:"Break-even",fill:P.red,  fontSize:10}}/>
                    <ReferenceLine y={0.08} stroke={P.green} strokeDasharray="4 4" strokeWidth={1} label={{value:"Target 8%", fill:P.green,fontSize:10}}/>
                    <Line type="monotone" dataKey="margin" stroke={P.accent} strokeWidth={2.5}
                      dot={(props)=>{
                        const{cx,cy,payload}=props;
                        return payload.isToday
                          ? <circle key={cx+cy} cx={cx} cy={cy} r={6} fill={P.orange} stroke="white" strokeWidth={2}/>
                          : <circle key={cx+cy} cx={cx} cy={cy} r={3} fill={P.accent}/>;
                      }}/>
                  </LineChart>
                </ResponsiveContainer>
                <div style={{textAlign:"center",fontSize:11,color:P.orange,marginTop:6}}>
                  🟠 = current spot rate · Drag the AUD/USD slider to move the marker
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ══ TAB 1: COMMERCIAL INTELLIGENCE ══ */}
        {tab===1 && (
          <div style={{display:"flex",flexDirection:"column",gap:20}}>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:20}}>
              {/* Segments */}
              <div style={card}>
                <div style={{fontSize:14,fontWeight:700,color:P.navy,marginBottom:3}}>Customer segment profitability</div>
                <div style={{fontSize:12,color:P.grey,marginBottom:18}}>Which clients are worth prioritising?</div>
                {segments.map((s,i)=>(
                  <BarRow key={i} name={s.name} margin={s.margin}
                    sub={`${s.orders} orders/yr · ${s.vol.toLocaleString()}t · $${s.profit.toLocaleString()} profit`}/>
                ))}
                <Insight col={P.blueLight} bg="#EBF4FF" text="Home Builders earn 2× the margin of Infrastructure deals. Target smaller builders first as you expand state-by-state."/>
              </div>
              {/* Products */}
              <div style={card}>
                <div style={{fontSize:14,fontWeight:700,color:P.navy,marginBottom:3}}>Product margin ranking</div>
                <div style={{fontSize:12,color:P.grey,marginBottom:18}}>Which products earn the most per tonne?</div>
                {products.map((p,i)=>(
                  <BarRow key={i} name={p.name} margin={p.margin} rank={i+1}
                    sub={`${p.vol.toLocaleString()}t · $${p.profit.toLocaleString()} profit`}/>
                ))}
                <Insight col={P.green} bg={P.greenLight} text="Mesh (SL72/SL82) earns 10–13% vs 8–9% for standard rebar. Every tonne of mesh sold is worth more — push it harder."/>
              </div>
            </div>
            {/* States */}
            <div style={card}>
              <div style={{fontSize:14,fontWeight:700,color:P.navy,marginBottom:3}}>State revenue distribution</div>
              <div style={{fontSize:12,color:P.grey,marginBottom:18}}>Where is revenue coming from — and where to expand next?</div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:12}}>
                {states.map((s,i)=>(
                  <div key={i} style={{textAlign:"center",padding:"16px 10px",background:s.bg,borderRadius:12,border:`1px solid ${s.col}33`}}>
                    <div style={{fontSize:22,fontWeight:800,color:s.col,fontFamily:"DM Mono, monospace"}}>{s.code}</div>
                    <div style={{fontSize:14,fontWeight:700,color:P.navy,marginTop:4}}>${(s.rev/1000).toFixed(0)}K</div>
                    <div style={{fontSize:11,color:P.grey}}>{s.orders} orders</div>
                    <div style={{fontSize:11,color:P.grey}}>{(s.margin*100).toFixed(1)}% margin</div>
                    <div style={{marginTop:8,fontSize:10,fontWeight:700,color:s.col}}>{s.label}</div>
                  </div>
                ))}
              </div>
              <Insight col={P.yellow} bg={P.yellowLight} text="VIC and NSW are core. QLD is your next logical expansion — growing volume, strong margin. Don't spread across all states simultaneously."/>
            </div>
          </div>
        )}

        {/* ══ TAB 2: SOURCING RISK ══ */}
        {tab===2 && (
          <div style={{display:"flex",flexDirection:"column",gap:18}}>
            <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12}}>
              {countries.map((c,i)=>{
                const r=riskCfg[c.risk];
                return (
                  <div key={i} style={{...card,border:`1.5px solid ${r.col}33`}}>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:10}}>
                      <div style={{display:"flex",alignItems:"center",gap:10}}>
                        <span style={{fontSize:28}}>{c.flag}</span>
                        <div>
                          <div style={{fontSize:14,fontWeight:700,color:P.navy}}>{c.name}</div>
                          <div style={{fontSize:10,color:P.grey}}>{c.prods}</div>
                        </div>
                      </div>
                      <div style={{textAlign:"right"}}>
                        <div style={{fontSize:22,fontWeight:800,color:r.col,fontFamily:"DM Mono, monospace",lineHeight:1}}>{c.score}</div>
                        <div style={{fontSize:9,color:P.grey}}>/10</div>
                      </div>
                    </div>
                    <div style={{background:r.bg,borderRadius:8,padding:"7px 10px",marginBottom:10}}>
                      <div style={{fontSize:11,color:r.col,fontWeight:600}}>{c.case_}</div>
                    </div>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                      <div style={{fontSize:10,color:P.grey}}>Duty: {c.duty}</div>
                      <span style={{fontSize:10,fontWeight:700,background:r.bg,color:r.col,borderRadius:20,padding:"2px 10px"}}>{r.label}</span>
                    </div>
                  </div>
                );
              })}
            </div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
              {[
                {icon:"⚠️",title:"Malaysian mills — your primary network — are high risk right now",body:"Case 655 securities are live. Factor variable ADC duties into every landed cost before quoting clients. A surprise duty bill can wipe your entire margin on a deal.",col:P.red,bg:P.redLight},
                {icon:"✅",title:"Shift volume to South Korea and Singapore where possible",body:"South Korea is now Australia's #1 rebar supplier by volume with no current ADC case. Lower risk, competitive pricing — prioritise while Case 655 is active.",col:P.green,bg:P.greenLight},
                {icon:"🔄",title:"Monitor Case 655 — final determination expected 2026",body:"Duty rates could change significantly. Build flexibility into forward contracts. Avoid locking long-term fixed prices with Malaysian mills until outcome is confirmed.",col:P.orange,bg:P.orangeLight},
                {icon:"📋",title:"ACRS certification is non-negotiable regardless of country",body:"All mills must supply ACRS-certified product. Non-compliant imported steel carries WorkSafe Victoria liability risk — verify mill certification before every new contract.",col:P.blueLight,bg:"#EBF4FF"},
              ].map((r,i)=>(
                <div key={i} style={{background:r.bg,borderRadius:12,padding:18,borderLeft:`4px solid ${r.col}`}}>
                  <div style={{fontSize:13,fontWeight:700,color:P.navy,marginBottom:8}}>{r.icon} {r.title}</div>
                  <div style={{fontSize:12,color:P.grey,lineHeight:1.6}}>{r.body}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
