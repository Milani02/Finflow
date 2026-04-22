import { useState, useEffect, useMemo } from "react";
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import {
  Plus, Trash2, Sun, Moon, TrendingUp, TrendingDown,
  Wallet, X, ChevronDown, LayoutDashboard, Receipt,
  ArrowUpCircle, ArrowDownCircle, Sparkles,
} from "lucide-react";

/* ─── Configurações e Categorias ────────────────────────────────────────── */
const CATS_EXPENSE = ["Alimentação", "Lazer", "Contas", "Astra (Combustível/Manutenção)", "Faculdade", "Saúde", "Outros"];
const CATS_INCOME  = ["Biodinâmica (PJ)", "Serviços Extras", "Investimentos", "Outros"];
const MONTHS = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];

const CAT_COLOR = {
  "Alimentação":"#f97316", 
  "Lazer":"#a855f7", 
  "Contas":"#3b82f6",
  "Astra (Combustível/Manutenção)":"#eab308", 
  "Saúde":"#ec4899", 
  "Faculdade":"#06b6d4",
  "Outros":"#6b7280", 
  "Biodinâmica (PJ)":"#22c55e", 
  "Serviços Extras":"#34d399",
  "Investimentos":"#6366f1",
};

const fmt = (v) => new Intl.NumberFormat("pt-BR",{ style:"currency", currency:"BRL" }).format(v);
const uid = () => Math.random().toString(36).slice(2,10);

/* ─── Tooltip Customizado ────────────────────────────────────────────────── */
const CustomTooltip = ({ active, payload, label, dark }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      backgroundColor: dark ? "#111827" : "#fff",
      border: `1px solid ${dark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)"}`,
      borderRadius: 12, padding: "10px 14px", fontSize: 12,
      color: dark ? "#e2e8f0" : "#1e293b",
      boxShadow: "0 8px 24px rgba(0,0,0,0.2)",
    }}>
      {label && <div style={{ fontWeight:600, marginBottom:6 }}>{label}</div>}
      {payload.map((p,i) => (
        <div key={i} style={{ display:"flex", alignItems:"center", gap:6, marginBottom:2 }}>
          <div style={{ width:8, height:8, borderRadius:"50%", backgroundColor:p.color }} />
          <span style={{ opacity:.7 }}>{p.name}:</span>
          <span style={{ fontWeight:600 }}>{fmt(p.value)}</span>
        </div>
      ))}
    </div>
  );
};

/* ─── Aplicação Principal ────────────────────────────────────────────────── */
export default function App() {
  const [dark, setDark] = useState(true);
  const [tab,  setTab]  = useState("dashboard");

  // Data atual para filtros e formulário
  const todayDate = new Date();
  const todayStr = todayDate.toISOString().split('T')[0];
  const [month, setMonth] = useState(todayDate.getMonth());
  const [year,  setYear]  = useState(todayDate.getFullYear());

  // Estado das transações - Iniciando vazio com nova chave no LocalStorage
  const [txs, setTxs] = useState(() => {
    try { 
      const s = localStorage.getItem("finflow_v1_prod"); 
      return s ? JSON.parse(s) : []; 
    } catch { return []; }
  });

  const [form, setForm] = useState({ 
    description: "", 
    amount: "", 
    date: todayStr, 
    category: "Alimentação", 
    type: "expense" 
  });
  
  const [showForm, setShowForm] = useState(false);
  const [err, setErr] = useState("");
  const [deleting, setDeleting] = useState(null);

  useEffect(() => { 
    localStorage.setItem("finflow_v1_prod", JSON.stringify(txs)); 
  }, [txs]);

  /* ── Cálculos de Dados ────────────────────────────────────────────── */
  const filtered = useMemo(() =>
    txs.filter(t => { 
      const d = new Date(t.date + "T12:00"); 
      return d.getMonth() === month && d.getFullYear() === year; 
    }),
    [txs, month, year]
  );

  const { income, expense, balance } = useMemo(() => {
    const inc = filtered.filter(t=>t.type==="income").reduce((s,t)=>s+t.amount,0);
    const exp = filtered.filter(t=>t.type==="expense").reduce((s,t)=>s+t.amount,0);
    return { income: inc, expense: exp, balance: inc - exp };
  }, [filtered]);

  const catData = useMemo(() => {
    const m = {};
    filtered.filter(t=>t.type==="expense").forEach(t=>{ m[t.category]=(m[t.category]||0)+t.amount; });
    return Object.entries(m).map(([name,value])=>({ name, value })).sort((a,b)=>b.value-a.value);
  }, [filtered]);

  const barData = useMemo(() => {
    return Array.from({length:6},(_,i)=>{
      const d = new Date(year, month-5+i, 1);
      const m2 = d.getMonth(), y2 = d.getFullYear();
      const sub = txs.filter(t=>{ 
        const td = new Date(t.date+"T12:00"); 
        return td.getMonth()===m2 && td.getFullYear()===y2; 
      });
      return {
        month: MONTHS[m2],
        Entradas: sub.filter(t=>t.type==="income").reduce((s,t)=>s+t.amount,0),
        Saídas: sub.filter(t=>t.type==="expense").reduce((s,t)=>s+t.amount,0),
      };
    });
  }, [txs, month, year]);

  /* ── Ações ───────────────────────────────────────────────────────── */
  const addTx = () => {
    if (!form.description.trim()) return setErr("Adicione uma descrição.");
    if (!form.amount || isNaN(+form.amount) || +form.amount <= 0) return setErr("Valor inválido.");
    if (!form.date) return setErr("Selecione uma data.");
    
    setTxs(p => [{ ...form, id:uid(), amount:+form.amount }, ...p]);
    setForm({ description:"", amount:"", date: todayStr, category:"Alimentação", type:"expense" });
    setErr(""); 
    setShowForm(false);
  };

  const deleteTx = (id) => {
    setDeleting(id);
    setTimeout(() => { 
      setTxs(p=>p.filter(t=>t.id!==id)); 
      setDeleting(null); 
    }, 280);
  };

  /* ── Design System ────────────────────────────────────────────────── */
  const c = {
    bg:      dark ? "#060c1a" : "#f0f4ff",
    surface: dark ? "rgba(255,255,255,0.04)" : "rgba(255,255,255,0.85)",
    card:    dark ? "rgba(12,20,42,0.9)"     : "#ffffff",
    border:  dark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.08)",
    text:    dark ? "#e2e8f8" : "#0d1526",
    muted:   dark ? "#5a7090" : "#8899bb",
    green:   "#22c55e",
    red:     "#f43f5e",
    indigo:  "#6366f1",
    navBg:   dark ? "rgba(6,12,26,0.92)" : "rgba(240,244,255,0.92)",
  };

  const years = [2025, 2026, 2027];

  return (
    <div style={{ minHeight:"100vh", backgroundColor:c.bg, color:c.text, fontFamily:"'Plus Jakarta Sans',sans-serif", transition:"all 0.3s" }}>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&family=JetBrains+Mono:wght@500&display=swap');
        *{box-sizing:border-box;margin:0;padding:0;}
        .tx-item{transition:all .28s}
        .fade-up{animation:fadeUp .38s ease both}
        @keyframes fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
        .deleting{opacity:0!important;transform:translateX(16px)!important}
        input, select { outline: none; transition: border 0.2s; }
        input:focus, select:focus { border-color: ${c.indigo} !important; }
        @media (max-width: 768px) {
          .grid-summary { grid-template-columns: 1fr !important; }
          .grid-charts { grid-template-columns: 1fr !important; }
        }
      `}</style>

      {/* ── Navegação ───────────────────────────────────────────────── */}
      <nav style={{
        position:"sticky",top:0,zIndex:100,
        backgroundColor:c.navBg, backdropFilter:"blur(20px)",
        borderBottom:`1px solid ${c.border}`,
        height:64, display:"flex", alignItems:"center",
        justifyContent:"space-between", padding:"0 24px",
      }}>
        <div style={{ display:"flex", alignItems:"center", gap:10 }}>
          <div style={{
            width:34,height:34,borderRadius:10,
            background:"linear-gradient(135deg,#6366f1,#8b5cf6)",
            display:"flex",alignItems:"center",justifyContent:"center",
            boxShadow:"0 4px 12px rgba(99,102,241,.3)",
          }}>
            <Sparkles size={16} color="white"/>
          </div>
          <span style={{ fontWeight:800, fontSize:17, letterSpacing:"-0.5px" }}>finflow</span>
        </div>

        <div style={{ display:"flex",gap:4,padding:4,borderRadius:12,backgroundColor:c.surface,border:`1px solid ${c.border}` }}>
          <button onClick={()=>setTab("dashboard")} style={{
            padding:"6px 14px", borderRadius:8, border:"none", fontSize:12, fontWeight:700,
            backgroundColor: tab==="dashboard" ? (dark?"rgba(99,102,241,.2)":"#fff") : "transparent",
            color: tab==="dashboard" ? c.indigo : c.muted,
          }}>Dashboard</button>
          <button onClick={()=>setTab("transactions")} style={{
            padding:"6px 14px", borderRadius:8, border:"none", fontSize:12, fontWeight:700,
            backgroundColor: tab==="transactions" ? (dark?"rgba(99,102,241,.2)":"#fff") : "transparent",
            color: tab==="transactions" ? c.indigo : c.muted,
          }}>Transações</button>
        </div>

        <button onClick={()=>setDark(d=>!d)} style={{
          width:36,height:36,borderRadius:10,border:`1px solid ${c.border}`,
          backgroundColor:c.surface, color:c.text, display:"flex",alignItems:"center",justifyContent:"center"
        }}>
          {dark ? <Sun size={15}/> : <Moon size={15}/>}
        </button>
      </nav>

      {/* ── Conteúdo ────────────────────────────────────────────────── */}
      <main style={{ maxWidth:1100, margin:"0 auto", padding:"24px" }}>

        {/* Header e Filtros */}
        <div style={{ display:"flex",flexWrap:"wrap",gap:16,justifyContent:"space-between",alignItems:"center",marginBottom:24 }}>
          <div>
            <h1 style={{ fontSize:20,fontWeight:800 }}>{tab==="dashboard" ? "Resumo Financeiro" : "Lista de Atividades"}</h1>
            <p style={{ fontSize:12,color:c.muted }}>{MONTHS[month]} de {year}</p>
          </div>

          <div style={{ display:"flex",gap:8 }}>
            <select value={month} onChange={e=>setMonth(+e.target.value)} style={{ padding:8,borderRadius:10,border:`1px solid ${c.border}`,backgroundColor:c.card,color:c.text,fontSize:12,fontWeight:600 }}>
              {MONTHS.map((m,i)=><option key={i} value={i}>{m}</option>)}
            </select>
            <select value={year} onChange={e=>setYear(+e.target.value)} style={{ padding:8,borderRadius:10,border:`1px solid ${c.border}`,backgroundColor:c.card,color:c.text,fontSize:12,fontWeight:600 }}>
              {years.map(y=><option key={y} value={y}>{y}</option>)}
            </select>
            {tab==="transactions" && (
              <button onClick={()=>setShowForm(!showForm)} style={{ padding:"8px 16px",borderRadius:10,border:"none",background:c.indigo,color:"white",fontSize:12,fontWeight:700 }}>
                {showForm ? "Fechar" : "Novo Lançamento"}
              </button>
            )}
          </div>
        </div>

        {/* Dashboard View */}
        {tab==="dashboard" && (
          <div className="fade-up">
            <div className="grid-summary" style={{ display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:16,marginBottom:20 }}>
              {[
                { label:"Disponível", v:balance, c:balance>=0?c.green:c.red, icon:<Wallet size={18}/> },
                { label:"Ganhos", v:income, c:c.green, icon:<TrendingUp size={18}/> },
                { label:"Gastos", v:expense, c:c.red, icon:<TrendingDown size={18}/> },
              ].map((card,i)=>(
                <div key={i} style={{ padding:24,borderRadius:20,backgroundColor:c.card,border:`1px solid ${c.border}`,boxShadow:"0 4px 20px rgba(0,0,0,0.05)" }}>
                  <div style={{ display:"flex",justifyContent:"space-between",color:c.muted,fontSize:11,fontWeight:700,textTransform:"uppercase",marginBottom:12 }}>
                    {card.label} {card.icon}
                  </div>
                  <div style={{ fontSize:26,fontWeight:800,color:card.c,fontFamily:"'JetBrains Mono',monospace" }}>{fmt(card.v)}</div>
                </div>
              ))}
            </div>

            <div className="grid-charts" style={{ display:"grid",gridTemplateColumns:"1.6fr 1fr",gap:16 }}>
              <div style={{ padding:24,borderRadius:20,backgroundColor:c.card,border:`1px solid ${c.border}` }}>
                <h3 style={{ fontSize:14,fontWeight:700,marginBottom:20 }}>Fluxo Mensal</h3>
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={barData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={dark?"rgba(255,255,255,0.05)":"rgba(0,0,0,0.05)"}/>
                    <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fontSize:11,fill:c.muted}}/>
                    <YAxis axisLine={false} tickLine={false} tick={{fontSize:11,fill:c.muted}} tickFormatter={v=>`R$${v}`}/>
                    <Tooltip content={<CustomTooltip dark={dark}/>}/>
                    <Bar dataKey="Entradas" fill={c.green} radius={[4,4,0,0]}/>
                    <Bar dataKey="Saídas" fill={c.red} radius={[4,4,0,0]}/>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div style={{ padding:24,borderRadius:20,backgroundColor:c.card,border:`1px solid ${c.border}` }}>
                <h3 style={{ fontSize:14,fontWeight:700,marginBottom:20 }}>Gastos por Categoria</h3>
                {catData.length === 0 ? (
                  <div style={{ height:200,display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,color:c.muted }}>Sem dados para exibir</div>
                ) : (
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                      <Pie data={catData} innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value" stroke="none">
                        {catData.map((e,i)=><Cell key={i} fill={CAT_COLOR[e.name] || "#6b7280"}/>)}
                      </Pie>
                      <Tooltip content={<CustomTooltip dark={dark}/>}/>
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Transactions View */}
        {tab==="transactions" && (
          <div className="fade-up">
            {showForm && (
              <div style={{ padding:24,borderRadius:20,backgroundColor:c.card,border:`1px solid ${c.border}`,marginBottom:24,boxShadow:"0 10px 30px rgba(0,0,0,0.1)" }}>
                <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fit, minmax(200px, 1fr))",gap:16 }}>
                  <div>
                    <label style={{ fontSize:11,fontWeight:700,color:c.muted,display:"block",marginBottom:6 }}>DESCRIÇÃO</label>
                    <input type="text" value={form.description} onChange={e=>setForm({...form,description:e.target.value})} style={{ width:"100%",padding:12,borderRadius:10,border:`1px solid ${c.border}`,backgroundColor:c.surface,color:c.text }}/>
                  </div>
                  <div>
                    <label style={{ fontSize:11,fontWeight:700,color:c.muted,display:"block",marginBottom:6 }}>VALOR (R$)</label>
                    <input type="number" value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})} style={{ width:"100%",padding:12,borderRadius:10,border:`1px solid ${c.border}`,backgroundColor:c.surface,color:c.text }}/>
                  </div>
                  <div>
                    <label style={{ fontSize:11,fontWeight:700,color:c.muted,display:"block",marginBottom:6 }}>CATEGORIA</label>
                    <select value={form.category} onChange={e=>setForm({...form,category:e.target.value})} style={{ width:"100%",padding:12,borderRadius:10,border:`1px solid ${c.border}`,backgroundColor:c.surface,color:c.text }}>
                      {(form.type==="income" ? CATS_INCOME : CATS_EXPENSE).map(cat=><option key={cat}>{cat}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize:11,fontWeight:700,color:c.muted,display:"block",marginBottom:6 }}>TIPO</label>
                    <div style={{ display:"flex",gap:8 }}>
                      <button onClick={()=>setForm({...form,type:"expense",category:"Alimentação"})} style={{ flex:1,padding:10,borderRadius:10,border:"none",fontSize:12,fontWeight:700,background:form.type==="expense"?c.red:c.surface,color:form.type==="expense"?"white":c.muted }}>Saída</button>
                      <button onClick={()=>setForm({...form,type:"income",category:"Biodinâmica (PJ)"})} style={{ flex:1,padding:10,borderRadius:10,border:"none",fontSize:12,fontWeight:700,background:form.type==="income"?c.green:c.surface,color:form.type==="income"?"white":c.muted }}>Entrada</button>
                    </div>
                  </div>
                </div>
                {err && <p style={{ color:c.red,fontSize:12,marginTop:12 }}>{err}</p>}
                <button onClick={addTx} style={{ marginTop:20,width:"100%",padding:14,borderRadius:12,border:"none",background:c.indigo,color:"white",fontWeight:800 }}>Salvar Transação</button>
              </div>
            )}

            <div style={{ borderRadius:20,backgroundColor:c.card,border:`1px solid ${c.border}`,overflow:"hidden" }}>
              {filtered.length === 0 ? (
                <div style={{ padding:60,textAlign:"center",color:c.muted }}>
                  <Receipt size={40} style={{ marginBottom:12,opacity:0.2 }}/>
                  <p>Nenhum registro encontrado para este mês.</p>
                </div>
              ) : (
                filtered.map((tx,i)=>(
                  <div key={tx.id} className={`tx-item ${deleting===tx.id?"deleting":""}`} style={{ display:"flex",alignItems:"center",justifyContent:"space-between",padding:"16px 24px",borderBottom:i<filtered.length-1?`1px solid ${c.border}`:"none" }}>
                    <div style={{ display:"flex",alignItems:"center",gap:16 }}>
                      <div style={{ width:40,height:40,borderRadius:12,backgroundColor:tx.type==="income"?"rgba(34,197,94,0.1)":"rgba(244,63,94,0.1)",display:"flex",alignItems:"center",justifyContent:"center",color:tx.type==="income"?c.green:c.red }}>
                        {tx.type==="income" ? <ArrowUpCircle size={20}/> : <ArrowDownCircle size={20}/>}
                      </div>
                      <div>
                        <div style={{ fontSize:14,fontWeight:600 }}>{tx.description}</div>
                        <div style={{ fontSize:11,color:c.muted }}>{tx.category} • {new Date(tx.date+"T12:00").toLocaleDateString('pt-BR')}</div>
                      </div>
                    </div>
                    <div style={{ display:"flex",alignItems:"center",gap:16 }}>
                      <span style={{ fontSize:15,fontWeight:800,color:tx.type==="income"?c.green:c.red,fontFamily:"'JetBrains Mono',monospace" }}>
                        {tx.type==="income"?"+":"-"}{fmt(tx.amount)}
                      </span>
                      <button onClick={()=>deleteTx(tx.id)} style={{ padding:8,borderRadius:8,border:"none",background:"transparent",color:c.muted }}><Trash2 size={16}/></button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}