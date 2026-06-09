import { useState, useEffect, useCallback } from "react";
import {
  signInWithEmailAndPassword, createUserWithEmailAndPassword,
  signInWithPopup, signOut, onAuthStateChanged, updateProfile
} from "firebase/auth";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { auth, db, googleProvider } from "./firebase";
import {
  RadialBarChart, RadialBar, ResponsiveContainer, PolarAngleAxis,
  BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid
} from "recharts";

// ── Colors ────────────────────────────────────────────────────────────────────
const C = {
  bg: "#FFF5F0", pink1: "#FFB8C6", pink2: "#E8788A",
  burg: "#7D1035", burgL: "#9D1545", white: "#ffffff",
  gray100: "#f9f0f2", gray200: "#f0e0e5", gray400: "#b08090",
  gray500: "#8a6070", gray700: "#4a2535", gray900: "#2a0f1a",
};

// ── Global styles ─────────────────────────────────────────────────────────────
const STYLE = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap');
  *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'Plus Jakarta Sans',sans-serif;background:${C.bg};color:${C.gray900};min-height:100vh}
  .warm-bg{
    background:
      radial-gradient(ellipse 70% 50% at 0% 0%,rgba(232,120,138,.15) 0%,transparent 55%),
      radial-gradient(ellipse 60% 60% at 100% 10%,rgba(255,184,198,.18) 0%,transparent 50%),
      ${C.bg};
    min-height:100vh;
  }
  .card{background:rgba(255,255,255,.92);border:1.5px solid rgba(255,184,198,.35);box-shadow:0 4px 24px rgba(125,16,53,.08),0 1px 4px rgba(0,0,0,.04);backdrop-filter:blur(10px)}
  .btn{font-family:'Plus Jakarta Sans',sans-serif;font-weight:600;font-size:15px;padding:12px 28px;border:none;border-radius:12px;cursor:pointer;transition:all .2s}
  .btn-p{background:linear-gradient(135deg,${C.pink2},${C.burg});color:#fff;box-shadow:0 4px 14px rgba(125,16,53,.28)}
  .btn-p:hover{transform:translateY(-1px);box-shadow:0 6px 20px rgba(125,16,53,.36)}
  .btn-p:disabled{opacity:.6;cursor:not-allowed;transform:none}
  .btn-o{background:transparent;color:${C.burg};border:1.5px solid ${C.pink2}}
  .btn-o:hover{background:rgba(255,184,198,.15)}
  .btn-g{background:transparent;color:${C.gray500};border:none;padding:8px 16px;border-radius:10px;font-family:'Plus Jakarta Sans',sans-serif;font-weight:500;font-size:14px;cursor:pointer;transition:all .18s}
  .btn-g:hover{background:rgba(255,184,198,.2);color:${C.gray700}}
  .btn-google{background:#fff;color:#3c4043;border:1.5px solid #dadce0;display:flex;align-items:center;gap:10px;justify-content:center;width:100%;padding:12px;border-radius:12px;font-family:'Plus Jakarta Sans',sans-serif;font-weight:500;font-size:14px;cursor:pointer;transition:all .18s;box-shadow:0 1px 4px rgba(0,0,0,.08)}
  .btn-google:hover{box-shadow:0 2px 8px rgba(0,0,0,.14)}
  .inp{width:100%;padding:12px 16px;font-family:'Plus Jakarta Sans',sans-serif;font-size:14px;background:rgba(255,255,255,.9);border:1.5px solid rgba(255,184,198,.5);border-radius:12px;color:${C.gray900};outline:none;transition:border-color .18s,box-shadow .18s}
  .inp:focus{border-color:${C.pink2};box-shadow:0 0 0 3px rgba(232,120,138,.15)}
  .inp::placeholder{color:${C.gray400}}
  .nav{position:sticky;top:0;z-index:100;background:rgba(255,245,240,.9);backdrop-filter:blur(12px);border-bottom:1px solid rgba(255,184,198,.3);padding:0 32px;height:64px;display:flex;align-items:center;justify-content:space-between}
  .badge{display:inline-flex;align-items:center;gap:5px;background:rgba(255,184,198,.25);color:${C.burg};border:1px solid rgba(232,120,138,.3);border-radius:999px;font-size:12px;font-weight:600;padding:4px 12px}
  .section{padding:80px 32px;max-width:1100px;margin:0 auto}
  .divider{display:flex;align-items:center;gap:12px;margin:16px 0}
  .divider::before,.divider::after{content:'';flex:1;height:1px;background:rgba(255,184,198,.4)}
  .divider span{font-size:12px;color:${C.gray400};white-space:nowrap}
  @keyframes fadeUp{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:translateY(0)}}
  .fu{animation:fadeUp .5s ease both}
  .fu2{animation:fadeUp .5s .1s ease both}
  .fu3{animation:fadeUp .5s .2s ease both}
  @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
  .float{animation:float 4s ease-in-out infinite}
  @keyframes spin{to{transform:rotate(360deg)}}
  .spin{animation:spin 1s linear infinite}
  .progress-ring{transition:stroke-dashoffset .6s ease}
  ::-webkit-scrollbar{width:6px}
  ::-webkit-scrollbar-thumb{background:${C.pink1};border-radius:999px}
  @media(max-width:700px){.section{padding:48px 16px}.nav{padding:0 16px}.hide-m{display:none!important}}
  select.inp{appearance:none;-webkit-appearance:none}
`;

// ── Icons ──────────────────────────────────────────────────────────────────────
const Logo = () => <svg width="28" height="28" viewBox="0 0 28 28" fill="none"><rect width="28" height="28" rx="8" fill={C.burg}/><path d="M6 14h4l2-6 4 12 2-6h4" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>;
const GoogleIcon = () => <svg width="18" height="18" viewBox="0 0 18 18"><path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4"/><path d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.258c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 009 18z" fill="#34A853"/><path d="M3.964 10.707A5.41 5.41 0 013.682 9c0-.593.102-1.17.282-1.707V4.961H.957A8.996 8.996 0 000 9c0 1.452.348 2.827.957 4.039l3.007-2.332z" fill="#FBBC05"/><path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 00.957 4.961L3.964 6.293C4.672 4.166 6.656 3.58 9 3.58z" fill="#EA4335"/></svg>;
const CheckIcon = () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M3 8l3.5 3.5L13 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>;
const PlusIcon = () => <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>;
const TrashIcon = () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M3 5h10M6 5V3h4v2M5 5l.75 8h4.5L11 5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/></svg>;
const ArrowR = () => <svg width="16" height="16" viewBox="0 0 18 18" fill="none"><path d="M4 9h10M10 5l4 4-4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>;
const FlameIcon = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 2c0 0-5 4-5 9a5 5 0 0010 0c0-2-1-4-2-5 0 2-1 3-3 3s-3-2-3-3c0 0 3 1 3-4z" fill={C.pink2} stroke={C.burg} strokeWidth="1.2"/></svg>;

// ── Progress Ring Component ────────────────────────────────────────────────────
function ProgressRing({ value, max, size = 120, stroke = 10, color, label, icon, unit }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const pct = Math.min(value / max, 1);
  const offset = circ - pct * circ;

  return (
    <div style={{ display:"flex",flexDirection:"column",alignItems:"center",gap:8 }}>
      <div style={{ position:"relative",width:size,height:size }}>
        <svg width={size} height={size} style={{ transform:"rotate(-90deg)" }}>
          <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="rgba(255,184,198,.25)" strokeWidth={stroke}/>
          <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={stroke}
            strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round" className="progress-ring"/>
        </svg>
        <div style={{ position:"absolute",inset:0,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center" }}>
          <span style={{ fontSize:22,marginBottom:2 }}>{icon}</span>
          <span style={{ fontWeight:700,fontSize:16,color:C.gray900 }}>{value}</span>
          <span style={{ fontSize:10,color:C.gray400 }}>{unit}</span>
        </div>
      </div>
      <div style={{ fontWeight:600,fontSize:13,color:C.gray700 }}>{label}</div>
      <div style={{ fontSize:11,color:C.gray400 }}>Goal: {max} {unit}</div>
    </div>
  );
}

// ── Navbar ─────────────────────────────────────────────────────────────────────
function Navbar({ setPage, user, logout }) {
  return (
    <nav className="nav">
      <div style={{ fontFamily:"'Plus Jakarta Sans',sans-serif",fontWeight:800,fontSize:20,color:C.burg,display:"flex",alignItems:"center",gap:8,cursor:"pointer" }} onClick={() => setPage("landing")}>
        <Logo/> FitPulse
      </div>
      <div style={{ display:"flex",alignItems:"center",gap:8 }}>
        {user ? (
          <>
            <button className="btn btn-g" onClick={() => setPage("dashboard")}>Dashboard</button>
            <button className="btn btn-g" onClick={() => setPage("log")}>Log Activity</button>
            <button className="btn btn-g" onClick={() => setPage("progress")}>Progress</button>
            <button className="btn btn-g" onClick={logout}>Sign out</button>
            <div style={{ width:34,height:34,borderRadius:"50%",background:`linear-gradient(135deg,${C.pink2},${C.burg})`,display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",fontWeight:700,fontSize:14,flexShrink:0 }}>
              {(user.displayName||user.email||"U")[0].toUpperCase()}
            </div>
          </>
        ) : (
          <>
            <button className="btn btn-g hide-m" onClick={() => setPage("pricing")}>Pricing</button>
            <button className="btn btn-g" onClick={() => setPage("login")}>Sign in</button>
            <button className="btn btn-p" style={{ padding:"9px 20px",fontSize:14 }} onClick={() => setPage("signup")}>Get started</button>
          </>
        )}
      </div>
    </nav>
  );
}

// ── Auth Page ──────────────────────────────────────────────────────────────────
function AuthPage({ mode, setPage, setUser }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const defaultGoals = { steps: 10000, calories: 2000, water: 8, workouts: 1 };

  const handleEmail = async () => {
    if (mode === "signup" && !name.trim()) { setErr("Please enter your name"); return; }
    if (!email.includes("@")) { setErr("Enter a valid email"); return; }
    if (pass.length < 6) { setErr("Password must be at least 6 characters"); return; }
    setLoading(true); setErr("");
    try {
      if (mode === "signup") {
        const cred = await createUserWithEmailAndPassword(auth, email, pass);
        await updateProfile(cred.user, { displayName: name });
        await setDoc(doc(db, "users", cred.user.uid), {
          name, email, plan: "free", logs: [], goals: defaultGoals, createdAt: Date.now()
        });
        setUser(cred.user);
      } else {
        const cred = await signInWithEmailAndPassword(auth, email, pass);
        setUser(cred.user);
      }
      setPage("dashboard");
    } catch (e) {
      const msgs = {
        "auth/email-already-in-use": "Email already registered. Sign in instead.",
        "auth/user-not-found": "No account found.",
        "auth/wrong-password": "Incorrect password.",
        "auth/invalid-credential": "Invalid email or password.",
      };
      setErr(msgs[e.code] || "Something went wrong.");
    } finally { setLoading(false); }
  };

  const handleGoogle = async () => {
    setLoading(true); setErr("");
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const ref = doc(db, "users", cred.user.uid);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          name: cred.user.displayName || "",
          email: cred.user.email || "",
          plan: "free", logs: [], goals: defaultGoals, createdAt: Date.now()
        });
      }
      setUser(cred.user);
      setPage("dashboard");
    } catch { setErr("Google sign-in failed."); }
    finally { setLoading(false); }
  };

  return (
    <div className="warm-bg" style={{ display:"flex",alignItems:"center",justifyContent:"center",minHeight:"calc(100vh - 64px)",padding:20 }}>
      <div className="card fu" style={{ width:"100%",maxWidth:420,borderRadius:24,padding:"44px 40px" }}>
        <div style={{ textAlign:"center",marginBottom:28 }}>
          <Logo/>
          <h2 style={{ fontWeight:800,fontSize:26,color:C.gray900,marginTop:12,marginBottom:6 }}>
            {mode === "signup" ? "Join FitPulse" : "Welcome back"}
          </h2>
          <p style={{ color:C.gray400,fontSize:14 }}>{mode === "signup" ? "Start your fitness journey today" : "Your progress is waiting"}</p>
        </div>
        <button className="btn-google" onClick={handleGoogle} disabled={loading}>
          <GoogleIcon/> Continue with Google
        </button>
        <div className="divider"><span>or continue with email</span></div>
        <div style={{ display:"flex",flexDirection:"column",gap:13 }}>
          {mode === "signup" && (
            <div>
              <label style={{ fontSize:13,fontWeight:500,color:C.gray500,display:"block",marginBottom:5 }}>Full name</label>
              <input className="inp" placeholder="Your name" value={name} onChange={e => setName(e.target.value)}/>
            </div>
          )}
          <div>
            <label style={{ fontSize:13,fontWeight:500,color:C.gray500,display:"block",marginBottom:5 }}>Email</label>
            <input className="inp" type="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)}/>
          </div>
          <div>
            <label style={{ fontSize:13,fontWeight:500,color:C.gray500,display:"block",marginBottom:5 }}>Password</label>
            <input className="inp" type="password" placeholder="••••••••" value={pass} onChange={e => setPass(e.target.value)} onKeyDown={e => e.key === "Enter" && handleEmail()}/>
          </div>
          {err && <div style={{ fontSize:13,color:C.burg,background:"rgba(255,184,198,.2)",border:"1px solid rgba(232,120,138,.3)",borderRadius:8,padding:"10px 14px" }}>{err}</div>}
          <button className="btn btn-p" style={{ width:"100%",padding:"13px",fontSize:15,marginTop:4 }} onClick={handleEmail} disabled={loading}>
            {loading ? "Please wait..." : mode === "signup" ? "Create account →" : "Sign in →"}
          </button>
        </div>
        <p style={{ textAlign:"center",marginTop:20,fontSize:13,color:C.gray400 }}>
          {mode === "signup" ? "Already have an account? " : "Don't have an account? "}
          <span style={{ color:C.burg,cursor:"pointer",fontWeight:600 }} onClick={() => setPage(mode === "signup" ? "login" : "signup")}>
            {mode === "signup" ? "Sign in" : "Sign up free"}
          </span>
        </p>
      </div>
    </div>
  );
}

// ── Log Activity Page ──────────────────────────────────────────────────────────
function LogActivity({ user, logs, setLogs }) {
  const [form, setForm] = useState({ type:"workout", name:"", duration:"", calories:"", steps:"", water:"", notes:"", date: new Date().toISOString().split("T")[0] });
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);

  const actTypes = [
    { value:"workout", label:"💪 Workout", fields:["name","duration","calories"] },
    { value:"steps",   label:"👟 Steps",   fields:["steps"] },
    { value:"water",   label:"💧 Water",   fields:["water"] },
    { value:"cardio",  label:"🏃 Cardio",  fields:["name","duration","calories"] },
    { value:"yoga",    label:"🧘 Yoga",    fields:["duration"] },
    { value:"cycle",   label:"🚴 Cycling", fields:["duration","calories"] },
  ];

  const current = actTypes.find(a => a.value === form.type);

  const handleSave = async () => {
    setLoading(true);
    const entry = { ...form, id: Date.now(), loggedAt: Date.now() };
    const updated = [entry, ...logs];
    setLogs(updated);
    if (user) {
      try { await updateDoc(doc(db, "users", user.uid), { logs: updated.slice(0, 100) }); } catch {}
    }
    setSaved(true);
    setForm({ type:"workout", name:"", duration:"", calories:"", steps:"", water:"", notes:"", date: new Date().toISOString().split("T")[0] });
    setTimeout(() => setSaved(false), 2000);
    setLoading(false);
  };

  return (
    <div className="warm-bg" style={{ minHeight:"calc(100vh - 64px)" }}>
      <div style={{ maxWidth:680,margin:"0 auto",padding:"44px 24px" }}>
        <div style={{ marginBottom:32 }}>
          <h1 style={{ fontWeight:800,fontSize:28,color:C.gray900,marginBottom:6 }}>Log Activity 💪</h1>
          <p style={{ color:C.gray400,fontSize:15 }}>Track what you did today</p>
        </div>

        <div className="card" style={{ borderRadius:20,padding:"32px" }}>
          {/* Activity type */}
          <div style={{ marginBottom:20 }}>
            <label style={{ fontSize:13,fontWeight:600,color:C.gray500,display:"block",marginBottom:10 }}>Activity type</label>
            <div style={{ display:"flex",flexWrap:"wrap",gap:8 }}>
              {actTypes.map(a => (
                <button key={a.value} onClick={() => setForm({...form, type:a.value})} style={{ padding:"8px 16px",borderRadius:999,fontSize:13,fontWeight:500,border:"1.5px solid",borderColor:form.type===a.value?C.pink2:"rgba(255,184,198,.4)",background:form.type===a.value?"rgba(232,120,138,.12)":"transparent",color:form.type===a.value?C.burg:C.gray500,cursor:"pointer",transition:"all .18s" }}>
                  {a.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:16 }}>
            <div>
              <label style={{ fontSize:13,fontWeight:500,color:C.gray500,display:"block",marginBottom:5 }}>Date</label>
              <input className="inp" type="date" value={form.date} onChange={e => setForm({...form,date:e.target.value})}/>
            </div>
            {current?.fields.includes("name") && (
              <div>
                <label style={{ fontSize:13,fontWeight:500,color:C.gray500,display:"block",marginBottom:5 }}>Exercise name</label>
                <input className="inp" placeholder="e.g. Push-ups, Running" value={form.name} onChange={e => setForm({...form,name:e.target.value})}/>
              </div>
            )}
            {current?.fields.includes("duration") && (
              <div>
                <label style={{ fontSize:13,fontWeight:500,color:C.gray500,display:"block",marginBottom:5 }}>Duration (minutes)</label>
                <input className="inp" type="number" placeholder="30" value={form.duration} onChange={e => setForm({...form,duration:e.target.value})}/>
              </div>
            )}
            {current?.fields.includes("calories") && (
              <div>
                <label style={{ fontSize:13,fontWeight:500,color:C.gray500,display:"block",marginBottom:5 }}>Calories burned</label>
                <input className="inp" type="number" placeholder="250" value={form.calories} onChange={e => setForm({...form,calories:e.target.value})}/>
              </div>
            )}
            {current?.fields.includes("steps") && (
              <div>
                <label style={{ fontSize:13,fontWeight:500,color:C.gray500,display:"block",marginBottom:5 }}>Steps count</label>
                <input className="inp" type="number" placeholder="8000" value={form.steps} onChange={e => setForm({...form,steps:e.target.value})}/>
              </div>
            )}
            {current?.fields.includes("water") && (
              <div>
                <label style={{ fontSize:13,fontWeight:500,color:C.gray500,display:"block",marginBottom:5 }}>Water (glasses)</label>
                <input className="inp" type="number" placeholder="8" value={form.water} onChange={e => setForm({...form,water:e.target.value})}/>
              </div>
            )}
          </div>

          <div style={{ marginBottom:20 }}>
            <label style={{ fontSize:13,fontWeight:500,color:C.gray500,display:"block",marginBottom:5 }}>Notes (optional)</label>
            <textarea className="inp" style={{ resize:"vertical",minHeight:80 }} placeholder="How did it feel? Any notes..." value={form.notes} onChange={e => setForm({...form,notes:e.target.value})}/>
          </div>

          <button className="btn btn-p" style={{ width:"100%",padding:"14px",fontSize:15,display:"flex",alignItems:"center",justifyContent:"center",gap:8 }} onClick={handleSave} disabled={loading}>
            {saved ? <><CheckIcon/> Saved!</> : loading ? "Saving..." : <><PlusIcon/> Log Activity</>}
          </button>
        </div>

        {/* Recent logs */}
        {logs.length > 0 && (
          <div style={{ marginTop:36 }}>
            <h3 style={{ fontWeight:700,fontSize:18,color:C.gray900,marginBottom:16 }}>Recent logs</h3>
            <div style={{ display:"flex",flexDirection:"column",gap:10 }}>
              {logs.slice(0,10).map((log,i) => (
                <div key={log.id||i} className="card" style={{ borderRadius:14,padding:"16px 20px",display:"flex",alignItems:"center",justifyContent:"space-between",gap:12 }}>
                  <div style={{ flex:1 }}>
                    <div style={{ fontWeight:600,fontSize:14,color:C.gray900,marginBottom:3,textTransform:"capitalize" }}>
                      {log.type} {log.name && `— ${log.name}`}
                    </div>
                    <div style={{ fontSize:12,color:C.gray400,display:"flex",gap:12,flexWrap:"wrap" }}>
                      {log.duration && <span>⏱ {log.duration} min</span>}
                      {log.calories && <span>🔥 {log.calories} cal</span>}
                      {log.steps && <span>👟 {log.steps} steps</span>}
                      {log.water && <span>💧 {log.water} glasses</span>}
                      <span>📅 {log.date}</span>
                    </div>
                  </div>
                  <button className="btn btn-g" style={{ padding:"4px 8px",color:"#ef4444",flexShrink:0 }} onClick={async () => {
                    const updated = logs.filter((_,j) => j !== i);
                    setLogs(updated);
                    if (user) await updateDoc(doc(db, "users", user.uid), { logs: updated });
                  }}><TrashIcon/></button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Dashboard ─────────────────────────────────────────────────────────────────
function Dashboard({ user, logs, goals, setPage }) {
  const today = new Date().toISOString().split("T")[0];
  const todayLogs = logs.filter(l => l.date === today);

  const todaySteps    = todayLogs.reduce((s,l) => s + (Number(l.steps)||0), 0);
  const todayCalories = todayLogs.reduce((s,l) => s + (Number(l.calories)||0), 0);
  const todayWater    = todayLogs.reduce((s,l) => s + (Number(l.water)||0), 0);
  const todayWorkouts = todayLogs.filter(l => ["workout","cardio","yoga","cycle"].includes(l.type)).length;

  const rings = [
    { value:todaySteps,    max:goals.steps,    color:C.pink2,  label:"Steps",    icon:"👟", unit:"steps" },
    { value:todayCalories, max:goals.calories, color:C.burg,   label:"Calories", icon:"🔥", unit:"kcal" },
    { value:todayWater,    max:goals.water,    color:"#60a5fa",label:"Water",     icon:"💧", unit:"glasses" },
    { value:todayWorkouts, max:goals.workouts, color:"#34d399",label:"Workouts",  icon:"💪", unit:"sessions" },
  ];

  // Last 7 days bar chart data
  const last7 = Array.from({length:7},(_,i) => {
    const d = new Date(); d.setDate(d.getDate() - (6-i));
    const ds = d.toISOString().split("T")[0];
    const dl = logs.filter(l => l.date === ds);
    return {
      day: d.toLocaleDateString("en",{weekday:"short"}),
      calories: dl.reduce((s,l) => s+(Number(l.calories)||0),0),
      steps: Math.round(dl.reduce((s,l) => s+(Number(l.steps)||0),0)/100)/10,
    };
  });

  return (
    <div className="warm-bg" style={{ minHeight:"calc(100vh - 64px)" }}>
      <div style={{ maxWidth:1000,margin:"0 auto",padding:"40px 28px" }}>
        <div style={{ display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:32,flexWrap:"wrap",gap:14 }}>
          <div>
            <h1 style={{ fontWeight:800,fontSize:28,color:C.gray900,marginBottom:4 }}>
              Hey {(user?.displayName||user?.email||"champ").split(" ")[0]} 👋
            </h1>
            <p style={{ color:C.gray400,fontSize:14 }}>Here's your fitness summary for today.</p>
          </div>
          <button className="btn btn-p" style={{ display:"flex",alignItems:"center",gap:7,padding:"11px 22px",fontSize:14 }} onClick={() => setPage("log")}>
            <PlusIcon/> Log Activity
          </button>
        </div>

        {/* Today's progress rings */}
        <div className="card" style={{ borderRadius:20,padding:"32px",marginBottom:24 }}>
          <h3 style={{ fontWeight:700,fontSize:17,color:C.gray900,marginBottom:28 }}>Today's Progress</h3>
          <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))",gap:24,justifyItems:"center" }}>
            {rings.map((r,i) => <ProgressRing key={i} {...r}/>)}
          </div>
        </div>

        {/* Weekly chart */}
        <div className="card" style={{ borderRadius:20,padding:"28px",marginBottom:24 }}>
          <h3 style={{ fontWeight:700,fontSize:17,color:C.gray900,marginBottom:20 }}>Weekly Calories Burned</h3>
          {logs.length === 0 ? (
            <div style={{ textAlign:"center",padding:"32px",color:C.gray400,fontSize:14 }}>
              No data yet — start logging activities to see your chart!
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={last7} margin={{top:0,right:0,left:-20,bottom:0}}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,184,198,.2)"/>
                <XAxis dataKey="day" tick={{fontSize:12,fill:C.gray400}} axisLine={false} tickLine={false}/>
                <YAxis tick={{fontSize:12,fill:C.gray400}} axisLine={false} tickLine={false}/>
                <Tooltip contentStyle={{borderRadius:10,border:`1px solid rgba(232,120,138,.3)`,background:"rgba(255,255,255,.95)"}} labelStyle={{color:C.gray700,fontWeight:600}} itemStyle={{color:C.pink2}}/>
                <Bar dataKey="calories" fill={C.pink2} radius={[6,6,0,0]} name="Calories"/>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Stats row */}
        <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))",gap:14,marginBottom:24 }}>
          {[
            {label:"Total logs",value:logs.length,icon:"📋",bg:"rgba(255,184,198,.2)"},
            {label:"Active days",value:new Set(logs.map(l=>l.date)).size,icon:"📅",bg:"rgba(232,120,138,.12)"},
            {label:"Total calories",value:logs.reduce((s,l)=>s+(Number(l.calories)||0),0),icon:"🔥",bg:"rgba(125,16,53,.08)"},
            {label:"Total steps",value:logs.reduce((s,l)=>s+(Number(l.steps)||0),0).toLocaleString(),icon:"👟",bg:"rgba(255,184,198,.2)"},
          ].map((s,i) => (
            <div key={i} className="card" style={{ borderRadius:16,padding:"20px",background:s.bg }}>
              <div style={{ fontSize:22,marginBottom:6 }}>{s.icon}</div>
              <div style={{ fontWeight:700,fontSize:22,color:C.gray900 }}>{s.value}</div>
              <div style={{ fontSize:12,color:C.gray500 }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* CTA */}
        <div className="card" style={{ borderRadius:20,padding:"26px",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:14,background:`linear-gradient(135deg,rgba(255,184,198,.25),rgba(232,120,138,.1))` }}>
          <div>
            <h3 style={{ fontWeight:700,fontSize:17,color:C.gray900,marginBottom:5 }}>View your full progress</h3>
            <p style={{ color:C.gray500,fontSize:14 }}>See trends, streaks and detailed stats.</p>
          </div>
          <button className="btn btn-p" style={{ display:"flex",alignItems:"center",gap:7,fontSize:14 }} onClick={() => setPage("progress")}>
            View Progress <ArrowR/>
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Progress Page ──────────────────────────────────────────────────────────────
function Progress({ logs, goals, user, setGoals }) {
  const [editGoals, setEditGoals] = useState(false);
  const [tempGoals, setTempGoals] = useState(goals);

  const saveGoals = async () => {
    setGoals(tempGoals);
    if (user) await updateDoc(doc(db, "users", user.uid), { goals: tempGoals });
    setEditGoals(false);
  };

  // Last 14 days
  const last14 = Array.from({length:14},(_,i) => {
    const d = new Date(); d.setDate(d.getDate() - (13-i));
    const ds = d.toISOString().split("T")[0];
    const dl = logs.filter(l => l.date === ds);
    return {
      day: d.toLocaleDateString("en",{month:"short",day:"numeric"}),
      calories: dl.reduce((s,l) => s+(Number(l.calories)||0),0),
      steps: dl.reduce((s,l) => s+(Number(l.steps)||0),0),
      water: dl.reduce((s,l) => s+(Number(l.water)||0),0),
    };
  });

  const totalCalories = logs.reduce((s,l) => s+(Number(l.calories)||0),0);
  const totalSteps    = logs.reduce((s,l) => s+(Number(l.steps)||0),0);
  const activeDays    = new Set(logs.map(l => l.date)).size;
  const avgCalDay     = activeDays > 0 ? Math.round(totalCalories / activeDays) : 0;

  return (
    <div className="warm-bg" style={{ minHeight:"calc(100vh - 64px)" }}>
      <div style={{ maxWidth:980,margin:"0 auto",padding:"40px 28px" }}>
        <div style={{ display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:32,flexWrap:"wrap",gap:14 }}>
          <div>
            <h1 style={{ fontWeight:800,fontSize:28,color:C.gray900,marginBottom:4 }}>Progress 📈</h1>
            <p style={{ color:C.gray400,fontSize:14 }}>Your fitness journey over time.</p>
          </div>
          <button className="btn btn-o" style={{ fontSize:13,padding:"9px 18px" }} onClick={() => setEditGoals(true)}>Edit Goals</button>
        </div>

        {/* Summary stats */}
        <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:14,marginBottom:24 }}>
          {[
            {label:"Total workouts",value:logs.filter(l=>["workout","cardio","yoga","cycle"].includes(l.type)).length,icon:"💪"},
            {label:"Active days",value:activeDays,icon:"📅"},
            {label:"Total calories",value:totalCalories.toLocaleString(),icon:"🔥"},
            {label:"Avg cal/day",value:avgCalDay,icon:"📊"},
            {label:"Total steps",value:totalSteps.toLocaleString(),icon:"👟"},
            {label:"Total water",value:`${logs.reduce((s,l)=>s+(Number(l.water)||0),0)} glasses`,icon:"💧"},
          ].map((s,i) => (
            <div key={i} className="card" style={{ borderRadius:16,padding:"20px" }}>
              <div style={{ fontSize:22,marginBottom:6 }}>{s.icon}</div>
              <div style={{ fontWeight:700,fontSize:20,color:C.gray900 }}>{s.value}</div>
              <div style={{ fontSize:12,color:C.gray500,marginTop:2 }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* Line chart */}
        <div className="card" style={{ borderRadius:20,padding:"28px",marginBottom:24 }}>
          <h3 style={{ fontWeight:700,fontSize:17,color:C.gray900,marginBottom:20 }}>14-Day Calorie Trend</h3>
          {logs.length === 0 ? (
            <div style={{ textAlign:"center",padding:"32px",color:C.gray400,fontSize:14 }}>Log some activities to see your trend!</div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={last14} margin={{top:0,right:0,left:-20,bottom:0}}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,184,198,.2)"/>
                <XAxis dataKey="day" tick={{fontSize:10,fill:C.gray400}} axisLine={false} tickLine={false}/>
                <YAxis tick={{fontSize:11,fill:C.gray400}} axisLine={false} tickLine={false}/>
                <Tooltip contentStyle={{borderRadius:10,border:`1px solid rgba(232,120,138,.3)`,background:"rgba(255,255,255,.95)"}}/>
                <Bar dataKey="calories" fill={C.burg} radius={[5,5,0,0]} name="Calories"/>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Steps chart */}
        <div className="card" style={{ borderRadius:20,padding:"28px" }}>
          <h3 style={{ fontWeight:700,fontSize:17,color:C.gray900,marginBottom:20 }}>14-Day Steps</h3>
          {logs.length === 0 ? (
            <div style={{ textAlign:"center",padding:"32px",color:C.gray400,fontSize:14 }}>Log steps to see your trend!</div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={last14} margin={{top:0,right:0,left:-20,bottom:0}}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,184,198,.2)"/>
                <XAxis dataKey="day" tick={{fontSize:10,fill:C.gray400}} axisLine={false} tickLine={false}/>
                <YAxis tick={{fontSize:11,fill:C.gray400}} axisLine={false} tickLine={false}/>
                <Tooltip contentStyle={{borderRadius:10,border:`1px solid rgba(232,120,138,.3)`,background:"rgba(255,255,255,.95)"}}/>
                <Bar dataKey="steps" fill={C.pink2} radius={[5,5,0,0]} name="Steps"/>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Edit Goals Modal */}
      {editGoals && (
        <div style={{ position:"fixed",inset:0,background:"rgba(42,15,26,.35)",backdropFilter:"blur(4px)",zIndex:200,display:"flex",alignItems:"center",justifyContent:"center",padding:20 }}>
          <div className="card" style={{ width:"100%",maxWidth:420,borderRadius:24,padding:"36px" }}>
            <h3 style={{ fontWeight:700,fontSize:20,color:C.gray900,marginBottom:22 }}>Edit Daily Goals</h3>
            <div style={{ display:"flex",flexDirection:"column",gap:14 }}>
              {[
                {key:"steps",label:"Daily steps goal",icon:"👟"},
                {key:"calories",label:"Calories to burn",icon:"🔥"},
                {key:"water",label:"Water glasses",icon:"💧"},
                {key:"workouts",label:"Workout sessions",icon:"💪"},
              ].map(g => (
                <div key={g.key}>
                  <label style={{ fontSize:13,fontWeight:500,color:C.gray500,display:"block",marginBottom:5 }}>{g.icon} {g.label}</label>
                  <input className="inp" type="number" value={tempGoals[g.key]} onChange={e => setTempGoals({...tempGoals,[g.key]:Number(e.target.value)})}/>
                </div>
              ))}
              <div style={{ display:"flex",gap:10,marginTop:6 }}>
                <button className="btn btn-g" style={{ flex:1,border:"1.5px solid rgba(255,184,198,.4)" }} onClick={() => setEditGoals(false)}>Cancel</button>
                <button className="btn btn-p" style={{ flex:2 }} onClick={saveGoals}>Save Goals</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Landing Page ───────────────────────────────────────────────────────────────
function Landing({ setPage }) {
  const feats = [
    {e:"📊",t:"Progress Rings",d:"Beautiful circular progress rings show your daily goals at a glance."},
    {e:"🏃",t:"Activity Logging",d:"Log workouts, steps, calories, and water intake in seconds."},
    {e:"📈",t:"Weekly Charts",d:"See your calorie burn and step trends over the last 14 days."},
    {e:"🎯",t:"Custom Goals",d:"Set your own daily targets for steps, calories, water, and workouts."},
    {e:"☁️",t:"Cloud Sync",d:"Your data syncs to Firebase — access it from any device, anytime."},
    {e:"🔐",t:"Secure Auth",d:"Sign in with Google or email. Your data is private and secure."},
  ];

  return (
    <div className="warm-bg">
      <div style={{ maxWidth:1100,margin:"0 auto",padding:"80px 32px 40px",textAlign:"center" }}>
        <div className="fu" style={{ marginBottom:18 }}><span className="badge">💪 Your fitness journey starts here</span></div>
        <h1 className="fu2" style={{ fontWeight:800,fontSize:"clamp(36px,6vw,66px)",lineHeight:1.08,color:C.gray900,marginBottom:20,letterSpacing:"-.03em" }}>
          Track every rep,<br/><span style={{ color:C.burg }}>celebrate every win</span>
        </h1>
        <p className="fu3" style={{ fontSize:17,color:C.gray500,maxWidth:480,margin:"0 auto 32px",lineHeight:1.65 }}>
          FitPulse helps you log workouts, track steps, monitor calories and stay consistent — with beautiful progress rings and charts.
        </p>
        <div className="fu3" style={{ display:"flex",gap:12,justifyContent:"center",flexWrap:"wrap",marginBottom:60 }}>
          <button className="btn btn-p" style={{ fontSize:16,padding:"13px 34px" }} onClick={() => setPage("signup")}>Start for free →</button>
          <button className="btn btn-o" onClick={() => setPage("login")}>Sign in</button>
        </div>

        {/* Hero preview rings */}
        <div className="float">
          <div className="card" style={{ borderRadius:24,padding:"36px 40px",maxWidth:520,margin:"0 auto",display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:20,justifyItems:"center" }}>
            <ProgressRing value={7240} max={10000} color={C.pink2} label="Steps" icon="👟" unit="steps"/>
            <ProgressRing value={1450} max={2000} color={C.burg} label="Calories" icon="🔥" unit="kcal"/>
            <ProgressRing value={6} max={8} color="#60a5fa" label="Water" icon="💧" unit="glasses"/>
            <ProgressRing value={1} max={1} color="#34d399" label="Workouts" icon="💪" unit="sessions"/>
          </div>
        </div>
      </div>

      {/* Features */}
      <div className="section">
        <div style={{ textAlign:"center",marginBottom:48 }}>
          <span className="badge" style={{ marginBottom:14,display:"inline-flex" }}>Features</span>
          <h2 style={{ fontWeight:800,fontSize:"clamp(24px,4vw,40px)",color:C.gray900,letterSpacing:"-.02em" }}>Everything you need to stay fit</h2>
        </div>
        <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(290px,1fr))",gap:18 }}>
          {feats.map((f,i) => (
            <div key={i} className="card" style={{ borderRadius:18,padding:"26px" }}>
              <div style={{ fontSize:30,marginBottom:12 }}>{f.e}</div>
              <h3 style={{ fontWeight:700,fontSize:16,color:C.gray900,marginBottom:7 }}>{f.t}</h3>
              <p style={{ fontSize:13,color:C.gray500,lineHeight:1.65 }}>{f.d}</p>
            </div>
          ))}
        </div>
      </div>

      {/* CTA */}
      <div style={{ padding:"60px 32px",textAlign:"center" }}>
        <div className="card" style={{ maxWidth:520,margin:"0 auto",borderRadius:24,padding:"48px 36px" }}>
          <h2 style={{ fontWeight:800,fontSize:"clamp(22px,4vw,34px)",color:C.gray900,marginBottom:12,letterSpacing:"-.02em" }}>Ready to pulse? 💪</h2>
          <p style={{ color:C.gray500,marginBottom:24,fontSize:14 }}>Join thousands building better habits every day.</p>
          <button className="btn btn-p" style={{ fontSize:15,padding:"13px 38px" }} onClick={() => setPage("signup")}>Create free account →</button>
        </div>
      </div>

      <div style={{ borderTop:`1px solid rgba(255,184,198,.3)`,padding:"24px 32px",textAlign:"center" }}>
        <div style={{ display:"flex",alignItems:"center",justifyContent:"center",gap:8,marginBottom:6 }}><Logo/><span style={{ fontWeight:800,color:C.burg,fontSize:17 }}>FitPulse</span></div>
        <p style={{ fontSize:12,color:C.gray400 }}>© 2025 FitPulse. Built for movers and shakers.</p>
      </div>
    </div>
  );
}

// ── Pricing Page ───────────────────────────────────────────────────────────────
function Pricing({ setPage }) {
  const plans = [
    { name:"Starter",price:"$0",period:"/month",bg:"rgba(255,184,198,.1)",
      features:["7-day activity log","Basic progress rings","Steps & calorie tracking","Daily goals"] },
    { name:"Pro",price:"$8",period:"/month",popular:true,
      features:["Unlimited activity log","All charts & analytics","Custom goal setting","Cloud sync (Firebase)","Priority support","Export data as CSV"] },
    { name:"Elite",price:"$18",period:"/month",bg:"rgba(255,184,198,.1)",
      features:["Everything in Pro","AI workout suggestions","Personal trainer notes","Team challenges","Advanced analytics","Dedicated support"] },
  ];

  return (
    <div className="warm-bg">
      <div className="section" style={{ textAlign:"center" }}>
        <span className="badge" style={{ marginBottom:14,display:"inline-flex" }}>Simple pricing</span>
        <h1 style={{ fontWeight:800,fontSize:"clamp(28px,5vw,50px)",color:C.gray900,marginBottom:14,letterSpacing:"-.03em" }}>Invest in your fitness</h1>
        <p style={{ color:C.gray500,fontSize:16,maxWidth:400,margin:"0 auto 56px" }}>Start free. Upgrade when you're ready to go deeper.</p>
        <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(260px,1fr))",gap:18,maxWidth:860,margin:"0 auto" }}>
          {plans.map((p,i) => (
            <div key={i} className={i===1?"card":""} style={{ borderRadius:22,padding:"34px 26px",background:i!==1?p.bg||"rgba(255,184,198,.1)":undefined,border:i===1?`2px solid ${C.pink2}`:`1.5px solid rgba(255,184,198,.35)`,position:"relative",textAlign:"left" }}>
              {p.popular && <div style={{ position:"absolute",top:-13,left:"50%",transform:"translateX(-50%)",background:`linear-gradient(135deg,${C.pink2},${C.burg})`,color:"#fff",fontSize:11,fontWeight:700,padding:"4px 14px",borderRadius:999,whiteSpace:"nowrap" }}>Most popular</div>}
              <div style={{ fontWeight:800,fontSize:19,color:C.gray900,marginBottom:7 }}>{p.name}</div>
              <div style={{ display:"flex",alignItems:"baseline",gap:2,marginBottom:22 }}>
                <span style={{ fontWeight:800,fontSize:40,color:C.gray900 }}>{p.price}</span>
                <span style={{ color:C.gray400,fontSize:13 }}>{p.period}</span>
              </div>
              <div style={{ display:"flex",flexDirection:"column",gap:10,marginBottom:24 }}>
                {p.features.map((f,j) => <div key={j} style={{ display:"flex",alignItems:"center",gap:9,fontSize:13,color:C.gray500 }}><span style={{ color:C.pink2,flexShrink:0 }}><CheckIcon/></span>{f}</div>)}
              </div>
              <button className={`btn ${i===1?"btn-p":"btn-o"}`} style={{ width:"100%",textAlign:"center" }} onClick={() => setPage("signup")}>
                {i===0 ? "Get started free" : `Choose ${p.name}`}
              </button>
            </div>
          ))}
        </div>
        <p style={{ marginTop:36,color:C.gray400,fontSize:13 }}>All plans include a 14-day free trial. No credit card required.</p>
      </div>
    </div>
  );
}

// ── Root App ──────────────────────────────────────────────────────────────────
export default function App() {
  const [page, setPage] = useState("landing");
  const [user, setUser] = useState(null);
  const [logs, setLogs] = useState([]);
  const [goals, setGoals] = useState({ steps:10000, calories:2000, water:8, workouts:1 });
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const s = document.createElement("style");
    s.textContent = STYLE;
    document.head.appendChild(s);
    return () => document.head.removeChild(s);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser);
        try {
          const snap = await getDoc(doc(db, "users", firebaseUser.uid));
          if (snap.exists()) {
            const data = snap.data();
            setLogs(data.logs || []);
            setGoals(data.goals || { steps:10000, calories:2000, water:8, workouts:1 });
          }
        } catch {}
        setPage("dashboard");
      } else {
        setUser(null);
        setLogs([]);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const logout = async () => {
    await signOut(auth);
    setUser(null);
    setLogs([]);
    setPage("landing");
  };

  const nav = (p) => {
    if (["dashboard","log","progress"].includes(p) && !user) { setPage("login"); return; }
    setPage(p);
  };

  if (!authReady) return (
    <div style={{ display:"flex",alignItems:"center",justifyContent:"center",height:"100vh",flexDirection:"column",gap:16,background:C.bg }}>
      <div className="spin" style={{ width:32,height:32,border:`3px solid ${C.pink1}`,borderTopColor:C.burg,borderRadius:"50%" }}/>
      <span style={{ fontWeight:700,color:C.burg,fontSize:16 }}>Loading FitPulse...</span>
    </div>
  );

  return (
    <>
      <Navbar setPage={nav} user={user} logout={logout}/>
      {page==="landing"   && <Landing setPage={nav}/>}
      {page==="pricing"   && <Pricing setPage={nav}/>}
      {page==="signup"    && <AuthPage mode="signup" setPage={nav} setUser={setUser}/>}
      {page==="login"     && <AuthPage mode="login"  setPage={nav} setUser={setUser}/>}
      {page==="dashboard" && user && <Dashboard user={user} logs={logs} goals={goals} setPage={nav}/>}
      {page==="log"       && user && <LogActivity user={user} logs={logs} setLogs={setLogs}/>}
      {page==="progress"  && user && <Progress logs={logs} goals={goals} user={user} setGoals={setGoals}/>}
    </>
  );
}