"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { loadDB, saveDB, currentUser, PLANS } from "../../lib/db";

function badge(status) {
  if (status === "Removed") return "badge-removed";
  if (status === "In Review") return "badge-review";
  return "badge-submitted";
}

export default function Dashboard() {
  const [db, setDb] = useState(null);
  useEffect(() => { setDb(loadDB()); }, []);
  if (!db) return <section className="section"><div className="container"><p>Loading…</p></div></section>;
  const user = currentUser(db);
  if (!user) {
    return (
      <section className="section"><div className="container">
        <h1>Dashboard</h1>
        <p>Please sign up or login first to see your dashboard.</p>
        <Link className="btn" href="/auth">Sign up / Login</Link>
      </div></section>
    );
  }
  const myCases = db.cases;
  const pendingAlerts = db.alerts.filter((a) => a.status === "pending");
  const plan = PLANS[user.plan] || PLANS.free;
  function logout() {
    db.sessionPhone = null; saveDB(db);
    window.dispatchEvent(new Event("hh-auth"));
    setDb({ ...db });
  }
  return (
    <section className="section"><div className="container">
      <h1>Welcome, {user.name}</h1>
      <p className="muted">{user.role} · {user.phone} · Plan: {plan.name} {user.isAdmin ? "· HerHonour Admin" : ""}</p>
      <div className="grid grid-3">
        <div className="card stat"><b>{myCases.length}</b><span>total cases</span></div>
        <div className="card stat"><b>{myCases.filter((c) => c.status === "Removed").length}</b><span>removed</span></div>
        <div className="card stat"><b>{pendingAlerts.length}</b><span>alerts waiting for your confirmation</span></div>
      </div>
      <div className="grid grid-2">
        <div className="card">
          <h3>Your plan — {plan.name}</h3>
          <p className="price">Rs {plan.price}<span className="muted"> {plan.per}</span></p>
          <ul>{plan.features.map((f) => <li key={f}>{f}</li>)}</ul>
          <Link className="btn btn-small" href="/pricing">Change plan</Link>
        </div>
        <div className="card">
          <h3>Quick actions</h3>
          <p><Link className="btn btn-small" href="/report">Report a leak</Link> <Link className="btn btn-ghost btn-small" href="/hash-vault">Register a hash</Link></p>
          <p><Link className="btn btn-ghost btn-small" href="/monitoring">Check monitoring alerts</Link> <Link className="btn btn-ghost btn-small" href="/drafts">Takedown drafts</Link></p>
          <p><button className="btn btn-danger btn-small" onClick={logout}>Logout</button></p>
        </div>
      </div>
      <h2>Recent cases</h2>
      {myCases.map((c) => (
        <div className="card" key={c.id}>
          <p><strong>{c.id} — {c.title}</strong> <span className={`badge ${badge(c.status)}`}>{c.status}</span></p>
          <p className="muted">{c.type} · {c.platform} · Reported {new Date(c.createdAt).toLocaleDateString("en-IN")}</p>
          <Link href={`/cases/${c.id}`}>Open case →</Link>
        </div>
      ))}
      <h2>Alerts waiting for you</h2>
      {pendingAlerts.length === 0 ? <p>No pending alerts. Good news.</p> : pendingAlerts.map((a) => (
        <div className="card" key={a.id}>
          <p><strong>{a.title}</strong></p>
          <p className="muted">{a.source} · {new Date(a.detectedAt).toLocaleDateString("en-IN")}</p>
          <Link href="/monitoring">Confirm this alert →</Link>
        </div>
      ))}
      <p className="muted">Demo data is shown until real users report real cases. Hashes are stored, originals are never uploaded.</p>
    </div></section>
  );
}
