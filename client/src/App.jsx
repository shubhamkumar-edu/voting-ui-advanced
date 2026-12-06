import { useEffect, useMemo, useState } from "react";
import { Activity, ArrowRight, BarChart3, Check, CheckCircle2, ChevronRight, CircleUserRound, ClipboardList, DoorOpen, GraduationCap, LayoutDashboard, LockKeyhole, Plus, ShieldCheck, Users, Vote, X } from "lucide-react";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const colors = ["violet", "blue", "amber", "green"];

async function request(path, { token, ...options } = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Request failed.");
  return data;
}

function Brand() {
  return <div className="brand-mark"><div className="brand-icon"><Vote size={21} /></div><div><b>VoteSpace</b><span>STUDENT ELECTION PORTAL</span></div></div>;
}

function AuthScreen({ onAuth }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const update = e => setForm({ ...form, [e.target.name]: e.target.value });
  async function submit(e) {
    e.preventDefault(); setError(""); setBusy(true);
    try {
      const data = await request(`/auth/${mode}`, { method: "POST", body: JSON.stringify(form) });
      onAuth(data);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return <main className="auth-shell">
    <section className="auth-visual">
      <Brand />
      <div className="visual-copy">
        <div className="eyebrow"><span className="live-dot" /> CAMPUS DEMO ELECTION</div>
        <h1>Your voice.<br /><em>Your choice.</em></h1>
        <p>A simple, transparent demonstration of a digital campus voting experience.</p>
        <div className="visual-stats"><div><b>01</b><span>One account, one demo vote</span></div><div><b>02</b><span>Clear candidate information</span></div></div>
      </div>
      <div className="visual-foot"><ShieldCheck size={16} /> Educational prototype · Not for real elections</div>
    </section>
    <section className="auth-form-side">
      <div className="auth-card">
        <div className="mobile-brand"><Brand /></div>
        <div className="form-kicker">WELCOME TO VOTESPACE</div>
        <h2>{mode === "login" ? "Sign in to continue" : "Create your account"}</h2>
        <p className="muted">{mode === "login" ? "Access your campus demo election." : "Register with your demo voter details."}</p>
        <form onSubmit={submit}>
          {mode === "register" && <label>Full name<input name="name" value={form.name} onChange={update} placeholder="e.g. Shubham Kumar" required minLength="2" /></label>}
          <label>Email address<input name="email" type="email" value={form.email} onChange={update} placeholder="you@example.com" required /></label>
          <label>Password<input name="password" type="password" value={form.password} onChange={update} placeholder="At least 8 characters" required minLength="8" /></label>
          {error && <div className="alert error">{error}</div>}
          <button className="primary-btn full" disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"} <ArrowRight size={17} /></button>
        </form>
        <div className="switch-auth">{mode === "login" ? "New to VoteSpace?" : "Already registered?"} <button onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}>{mode === "login" ? "Create account" : "Sign in"}</button></div>
        <div className="demo-note"><LockKeyhole size={15} /> Demo only. Do not enter a real or reused password.</div>
      </div>
    </section>
  </main>;
}

function CandidateCard({ candidate, index, selected, disabled, onSelect }) {
  return <article className={`candidate-card ${selected ? "selected" : ""}`}>
    <div className={`candidate-avatar ${colors[index % colors.length]}`}>{candidate.name.split(" ").map(x => x[0]).slice(0, 2).join("").toUpperCase()}</div>
    <div className="candidate-info"><span className="candidate-label">CANDIDATE {String(index + 1).padStart(2, "0")}</span><h3>{candidate.name}</h3><p>{candidate.groupName}</p></div>
    <p className="manifesto">{candidate.manifesto || "No statement has been added yet."}</p>
    <button className={selected ? "selected-btn" : "outline-btn"} disabled={disabled} onClick={onSelect}>
      {selected ? <><Check size={16} /> Selected</> : <>Select candidate <ChevronRight size={16} /></>}
    </button>
  </article>;
}

function Results({ results }) {
  return <div className="panel">
    <div className="section-heading"><div><div className="form-kicker">LIVE DEMO TALLY</div><h2>Voting results</h2><p className="muted">Aggregate totals from this demonstration database.</p></div><div className="total-pill"><b>{results.totalVotes}</b><span>total votes</span></div></div>
    <div className="result-list">
      {results.results.map((r, i) => <div className="result-row" key={r.id}>
        <div className="result-top"><div className="result-person"><span className={`mini-avatar ${colors[i % colors.length]}`}>{r.name.split(" ").map(x => x[0]).slice(0,2).join("")}</span><div><b>{r.name}</b><span>{r.groupName}</span></div></div><div className="result-number"><b>{r.votes}</b><span>{r.percentage}%</span></div></div>
        <div className="progress-track"><div className={`progress-fill ${colors[i % colors.length]}`} style={{ width: `${r.percentage}%` }} /></div>
      </div>)}
      {!results.results.length && <p className="empty">No candidates have been added.</p>}
    </div>
  </div>;
}

function AdminPanel({ token, election, reload }) {
  const [form, setForm] = useState({ name: "", groupName: "", manifesto: "" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function addCandidate(e) {
    e.preventDefault(); setMessage(""); setError(""); setBusy(true);
    try {
      await request("/admin/candidates", { token, method: "POST", body: JSON.stringify(form) });
      setForm({ name: "", groupName: "", manifesto: "" });
      setMessage("Candidate added successfully."); reload();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  async function toggleElection() {
    setMessage(""); setError("");
    try {
      await request("/admin/election", { token, method: "PATCH", body: JSON.stringify({ isOpen: !election.isOpen }) });
      setMessage(`Demo election ${election.isOpen ? "closed" : "opened"}.`); reload();
    } catch (err) { setError(err.message); }
  }

  return <div className="admin-grid">
    <section className="panel">
      <div className="form-kicker">ELECTION CONTROL</div><h2>Election status</h2>
      <div className="status-card"><div className={`status-icon ${election.isOpen ? "open" : "closed"}`}><Activity size={22} /></div><div><b>{election.isOpen ? "Voting is open" : "Voting is closed"}</b><span>{election.isOpen ? "Eligible demo accounts can cast a vote." : "No further demo votes can be submitted."}</span></div><span className={`status-tag ${election.isOpen ? "open" : "closed"}`}>{election.isOpen ? "OPEN" : "CLOSED"}</span></div>
      <button className={election.isOpen ? "danger-btn" : "primary-btn"} onClick={toggleElection}>{election.isOpen ? "Close demo election" : "Open demo election"}</button>
      <p className="small-muted">This changes the demo application's voting availability.</p>
    </section>
    <section className="panel">
      <div className="form-kicker">CANDIDATE MANAGEMENT</div><h2>Add a candidate</h2>
      <form onSubmit={addCandidate} className="admin-form">
        <label>Candidate name<input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required minLength="2" maxLength="80" placeholder="Full name" /></label>
        <label>Party / group name<input value={form.groupName} onChange={e => setForm({ ...form, groupName: e.target.value })} required minLength="2" maxLength="80" placeholder="Group name" /></label>
        <label>Candidate statement<textarea value={form.manifesto} onChange={e => setForm({ ...form, manifesto: e.target.value })} maxLength="300" placeholder="Short statement or priorities…" /></label>
        {message && <div className="alert success">{message}</div>}{error && <div className="alert error">{error}</div>}
        <button className="primary-btn" disabled={busy}><Plus size={17} /> {busy ? "Adding…" : "Add candidate"}</button>
      </form>
    </section>
  </div>;
}

function App() {
  const [auth, setAuth] = useState(() => {
    const token = localStorage.getItem("voting_demo_token");
    const user = localStorage.getItem("voting_demo_user");
    return token && user ? { token, user: JSON.parse(user) } : null;
  });
  const [page, setPage] = useState("overview");
  const [election, setElection] = useState({ title: "Campus Student Council Demo Election", isOpen: true });
  const [candidates, setCandidates] = useState([]);
  const [results, setResults] = useState({ totalVotes: 0, results: [] });
  const [hasVoted, setHasVoted] = useState(false);
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);

  function saveAuth(data) {
    localStorage.setItem("voting_demo_token", data.token);
    localStorage.setItem("voting_demo_user", JSON.stringify(data.user));
    setAuth({ token: data.token, user: data.user });
    setHasVoted(Boolean(data.hasVoted));
  }
  function logout() {
    localStorage.removeItem("voting_demo_token"); localStorage.removeItem("voting_demo_user");
    setAuth(null); setPage("overview"); setSelected(null); setNotice(""); setError("");
  }
  async function loadData() {
    if (!auth?.token) return;
    setLoading(true); setError("");
    try {
      const [e, c, r, me] = await Promise.all([
        request("/election"), request("/candidates"), request("/results"),
        request("/me", { token: auth.token })
      ]);
      setElection(e); setCandidates(c); setResults(r); setHasVoted(me.hasVoted);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { loadData(); }, [auth?.token]);

  async function submitVote() {
    if (!selected) return;
    setConfirming(false); setNotice(""); setError("");
    try {
      const data = await request("/votes", { token: auth.token, method: "POST", body: JSON.stringify({ candidateId: selected }) });
      setHasVoted(true); setSelected(null); setNotice(data.message); setPage("results"); await loadData();
    } catch (err) { setError(err.message); }
  }

  const myCandidate = useMemo(() => candidates.find(c => c.id === selected), [candidates, selected]);
  const totalCandidates = candidates.length;

  if (!auth) return <AuthScreen onAuth={saveAuth} />;

  const nav = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "vote", label: "Cast your vote", icon: Vote },
    { id: "results", label: "Results", icon: BarChart3 },
    ...(auth.user.role === "admin" ? [{ id: "admin", label: "Admin panel", icon: ShieldCheck }] : [])
  ];

  return <div className="app-shell">
    <aside className="sidebar">
      <Brand />
      <div className="side-label">WORKSPACE</div>
      <nav>{nav.map(item => <button key={item.id} className={page === item.id ? "nav-item active" : "nav-item"} onClick={() => { setPage(item.id); setNotice(""); setError(""); }}><item.icon size={18} />{item.label}{page === item.id && <span className="nav-indicator" />}</button>)}</nav>
      <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><GraduationCap size={18} /></div><b>College project demo</b><span>Explore the interface and its components.</span></div><button className="profile-row" onClick={logout}><span className="profile-avatar">{auth.user.name?.[0]?.toUpperCase() || "U"}</span><span className="profile-text"><b>{auth.user.name}</b><small>{auth.user.role === "admin" ? "Administrator" : "Demo voter"}</small></span><DoorOpen size={17} /></button></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><div className="breadcrumb">Workspace <ChevronRight size={14} /> <b>{nav.find(n => n.id === page)?.label || "Overview"}</b></div><div className="top-actions"><span className={`election-indicator ${election.isOpen ? "open" : "closed"}`}><i />{election.isOpen ? "Election open" : "Election closed"}</span><span className="top-avatar">{auth.user.name?.[0]?.toUpperCase() || "U"}</span></div></header>
      <div className="content">
        {notice && <div className="alert success"><CheckCircle2 size={17} />{notice}<button onClick={() => setNotice("")}><X size={15} /></button></div>}
        {error && <div className="alert error">{error}<button onClick={() => setError("")}><X size={15} /></button></div>}
        {page === "overview" && <>
          <div className="welcome-row"><div><div className="form-kicker">YOUR CAMPUS. YOUR VOICE.</div><h1>Good day, {auth.user.name.split(" ")[0]} <span>✦</span></h1><p className="muted">Here’s an overview of the current demonstration election.</p></div><div className="date-chip"><span>DEMO PORTAL</span><b>VOTING 2026</b></div></div>
          <section className="hero-banner"><div className="hero-content"><span className="hero-tag"><span className="live-dot" /> CAMPUS ELECTION</span><h2>{election.title}</h2><p>Make your choice count in this interactive student election demonstration.</p><button className="hero-btn" onClick={() => setPage("vote")}>Go to voting <ArrowRight size={16} /></button></div><div className="hero-art"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="ballot-card"><div className="ballot-head"><span /><span /><span /></div><div className="ballot-line"><i /><b /></div><div className="ballot-line"><i /><b /></div><div className="ballot-check"><Check size={25} /></div></div></div></section>
          <div className="stats-grid"><div className="stat-card"><div className="stat-icon purple"><Users size={19} /></div><span>Available candidates</span><b>{totalCandidates}</b><small>Profiles in this election</small></div><div className="stat-card"><div className="stat-icon blue"><ClipboardList size={19} /></div><span>Total demo votes</span><b>{results.totalVotes}</b><small>Recorded in the database</small></div><div className="stat-card"><div className="stat-icon green"><CheckCircle2 size={19} /></div><span>Your voting status</span><b className="status-value">{hasVoted ? "Completed" : "Not voted"}</b><small>{hasVoted ? "Your account has submitted a vote" : "You can vote once in this demo"}</small></div></div>
          <div className="bottom-grid"><section className="panel quick-panel"><div className="section-heading"><div><div className="form-kicker">GET STARTED</div><h2>Quick actions</h2></div></div><button className="quick-action" onClick={() => setPage("vote")}><span className="quick-icon"><Vote size={18} /></span><span><b>Cast your vote</b><small>Review candidates and make your selection</small></span><ChevronRight size={18} /></button><button className="quick-action" onClick={() => setPage("results")}><span className="quick-icon blue"><BarChart3 size={18} /></span><span><b>View results</b><small>See the current aggregate vote count</small></span><ChevronRight size={18} /></button></section><section className="panel status-panel"><div className="form-kicker">ELECTION STATUS</div><h2>Current activity</h2><div className="activity-row"><span className={`activity-symbol ${election.isOpen ? "open" : "closed"}`}><Activity size={18} /></span><div><b>{election.isOpen ? "Voting is open" : "Voting is closed"}</b><span>{election.isOpen ? "Demo votes are being accepted." : "The administrator has paused voting."}</span></div></div><div className="activity-row"><span className="activity-symbol blue"><ShieldCheck size={18} /></span><div><b>One vote per account</b><span>Enforced by a unique database rule.</span></div></div></section></div>
        </>}
        {page === "vote" && <><div className="page-title"><div className="form-kicker">MAKE YOUR VOICE HEARD</div><h1>Choose your candidate</h1><p className="muted">Review each profile and select one candidate for the demo election.</p></div>
          {hasVoted ? <div className="panel completed-panel"><div className="completed-icon"><CheckCircle2 size={30} /></div><h2>Your demo vote is recorded</h2><p className="muted">This account has already submitted its vote. You can view the aggregate results.</p><button className="primary-btn" onClick={() => setPage("results")}>View results <ArrowRight size={16} /></button></div>
          : !election.isOpen ? <div className="panel completed-panel"><h2>Voting is currently closed</h2><p className="muted">Please check back after the administrator reopens the demo election.</p></div>
          : <><div className="candidate-grid">{candidates.map((candidate, i) => <CandidateCard key={candidate.id} candidate={candidate} index={i} selected={selected === candidate.id} disabled={hasVoted} onSelect={() => setSelected(candidate.id)} />)}</div>
            <div className="vote-footer"><span>{selected ? `Selected: ${myCandidate?.name}` : "Select one candidate to continue."}</span><button className="primary-btn" disabled={!selected} onClick={() => setConfirming(true)}>Review selection <ArrowRight size={16} /></button></div>
          </>}
        </>}
        {page === "results" && <><div className="page-title"><div className="form-kicker">ELECTION INSIGHTS</div><h1>Results overview</h1><p className="muted">A transparent view of the aggregate demonstration vote count.</p></div><Results results={results} /></>}
        {page === "admin" && auth.user.role === "admin" && <><div className="page-title"><div className="form-kicker">CONTROL CENTER</div><h1>Admin panel</h1><p className="muted">Manage demo candidates and the election's open or closed status.</p></div><AdminPanel token={auth.token} election={election} reload={loadData} /></>}
        <footer className="app-footer"><span>© 2026 VoteSpace · College project demonstration</span><span><ShieldCheck size={14} /> Educational prototype only</span></footer>
      </div>
    </main>
    {confirming && <div className="modal-backdrop" role="presentation"><div className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="confirm-title"><button className="modal-close" onClick={() => setConfirming(false)} aria-label="Close"><X size={18} /></button><div className="confirm-icon"><Vote size={24} /></div><div className="form-kicker">FINAL REVIEW</div><h2 id="confirm-title">Confirm your selection</h2><p className="muted">You selected the following candidate for this demo election:</p><div className="confirm-candidate"><div className="candidate-avatar violet">{myCandidate?.name.split(" ").map(x => x[0]).slice(0,2).join("")}</div><div><b>{myCandidate?.name}</b><span>{myCandidate?.groupName}</span></div></div><div className="alert warning">After submission, this demo account cannot vote again.</div><div className="modal-actions"><button className="outline-btn" onClick={() => setConfirming(false)}>Go back</button><button className="primary-btn" onClick={submitVote}>Confirm demo vote <Check size={16} /></button></div></div></div>}
    {loading && <div className="loading-indicator">Syncing demo data…</div>}
  </div>;
}

export default App;
