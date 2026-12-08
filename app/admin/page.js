"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { loadDB, saveDB, isAdmin, currentUser, PLANS } from "../../lib/db";

export default function Admin() {
  const [db, setDb] = useState(null);
  useEffect(() => { setDb(loadDB()); }, []);
  if (!db) return <section className="section"><div className="container"><p>Loading…</p></div></section>;
  const user = currentUser(db);
  if (!user) {
    return <section className="section"><div className="container"><h1>Admin dashboard</h1><p>Please login first.</p><Link className="btn" href="/auth">Sign up / Login</Link></div></section>;
  }
  if (!isAdmin(db)) {
    return <section className="section"><div className="container"><h1>Admin dashboard</h1><div className="error">Only the HerHonour team admin can open this page. The first account created on this site is the admin. You are logged in as {user.name} ({user.role}).</div><p><Link className="btn btn-ghost" href="/dashboard">Back to dashboard</Link></p></div></section>;
  }
  function confirmPayment(id) {
    const next = { ...db, subscriptions: db.subscriptions.map((s) => (s.id === id ? { ...s, status: "active" } : s)) };
    saveDB(next); setDb(next);
  }
  function setCaseStatus(id, status) {
    const next = { ...db, cases: db.cases.map((c) => (c.id === id ? { ...c, status, timeline: [...c.timeline, { date: new Date().toISOString(), text: "Admin set status to " + status + "." }] } : c)) };
    saveDB(next); setDb(next);
  }
  function closeTicket(id) {
    const next = { ...db, tickets: db.tickets.map((t) => (t.id === id ? { ...t, status: "Answered" } : t)) };
    saveDB(next); setDb(next);
  }
  return (
    <section className="section"><div className="container">
      <h1>Admin dashboard</h1>
      <p className="muted">HerHonour team admin: {user.name} · {user.phone}</p>
      <div className="grid grid-3">
        <div className="card stat"><b>{db.users.length}</b><span>registered users</span></div>
        <div className="card stat"><b>{db.cases.length}</b><span>total cases</span></div>
        <div className="card stat"><b>{db.subscriptions.filter((s) => s.status === "payment-pending").length}</b><span>payments pending</span></div>
      </div>
      <h2>All users</h2>
      {db.users.length === 0 ? <p>No users yet — create the first account on the signup page.</p> : (
        <table><thead><tr><th>Name</th><th>Phone</th><th>Role</th><th>Plan</th><th>Admin</th></tr></thead>
        <tbody>{db.users.map((u) => (<tr key={u.id}><td>{u.name}</td><td>{u.phone}</td><td>{u.role}</td><td>{PLANS[u.plan] ? PLANS[u.plan].name : u.plan}</td><td>{u.isAdmin ? "Yes" : "No"}</td></tr>))}</tbody></table>
      )}
      <h2>All cases</h2>
      {db.cases.map((c) => (
        <div className="card" key={c.id}>
          <p><strong>{c.id} — {c.title}</strong> <span className="badge">{c.status}</span></p>
          <p className="muted">{c.type} · {c.platform}</p>
          <p>
            <button className="btn btn-ghost btn-small" onClick={() => setCaseStatus(c.id, "In Review")}>Set In Review</button>{" "}
            <button className="btn btn-ghost btn-small" onClick={() => setCaseStatus(c.id, "Removed")}>Set Removed</button>{" "}
            <Link className="btn btn-small" href={`/cases/${c.id}`}>Open</Link>
          </p>
        </div>
      ))}
      <h2>Payments to confirm</h2>
      {db.subscriptions.map((s) => (
        <div className="card" key={s.id}>
          <p><strong>{s.id}</strong> · {s.plan} · Rs {s.amount} · <span className="badge badge-pending">{s.status}</span> · {s.userPhone} · {new Date(s.createdAt).toLocaleDateString("en-IN")}</p>
          {s.status === "payment-pending" && <p><button className="btn btn-small" onClick={() => confirmPayment(s.id)}>Confirm payment received</button></p>}
        </div>
      ))}
      <h2>Support tickets</h2>
      {db.tickets.map((t) => (
        <div className="card" key={t.id}>
          <p><strong>{t.id} — {t.subject}</strong> <span className={`badge ${t.status === "Open" ? "badge-open" : "badge-answered"}`}>{t.status}</span></p>
          <p>{t.message}</p>
          {t.status === "Open" && <p><button className="btn btn-small" onClick={() => closeTicket(t.id)}>Mark answered</button></p>}
        </div>
      ))}
    </div></section>
  );
}
