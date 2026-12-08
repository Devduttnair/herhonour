"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { loadDB, saveDB, currentUser, PLANS, EMERGENCY_PRICE, uid } from "../../lib/db";

export default function Pricing() {
  const [db, setDb] = useState(null);
  const [msg, setMsg] = useState("");
  useEffect(() => { setDb(loadDB()); }, []);
  if (!db) return <section className="section"><div className="container"><p>Loading…</p></div></section>;
  const user = currentUser(db);

  function subscribe(planId) {
    if (!user) { setMsg("Please sign up or login first, then choose a plan."); return; }
    const plan = PLANS[planId];
    const sub = { id: uid("S"), userPhone: user.phone, plan: planId, amount: plan.price, status: "payment-pending", createdAt: new Date().toISOString(), note: "Payment pending — no payment gateway connected yet. We will confirm payment manually." };
    const next = { ...db, subscriptions: [sub, ...db.subscriptions], users: db.users.map((u) => (u.phone === user.phone ? { ...u, plan: planId } : u)) };
    saveDB(next); setDb(next);
    setMsg(`${plan.name} selected. Recorded as payment-pending — no money was charged. We will confirm payment and activate your plan.`);
  }

  function emergency() {
    if (!user) { setMsg("Please sign up or login first, then order an emergency takedown."); return; }
    const order = { id: uid("E"), userPhone: user.phone, plan: "emergency", amount: EMERGENCY_PRICE, status: "payment-pending", createdAt: new Date().toISOString(), note: "Emergency takedown — 1 link. Payment pending, no gateway connected yet." };
    const next = { ...db, subscriptions: [order, ...db.subscriptions], emergencyOrders: [...(db.emergencyOrders || []), order] };
    saveDB(next); setDb(next);
    setMsg("Emergency takedown ordered (Rs 1,999 for 1 link). Recorded as payment-pending. Now report the link on the Report a Leak page so we can start at once.");
  }

  const plans = Object.values(PLANS);
  return (
    <section className="section"><div className="container">
      <h1>Pricing</h1>
      <p>Free basic protection for all women. Creators and agencies pay for faster scans and unlimited takedowns. No money is charged on this site yet — every paid order is recorded as <strong>payment-pending</strong> until we confirm payment.</p>
      {msg && <div className="success">{msg}</div>}
      <div className="grid grid-3">
        {plans.map((p) => (
          <div className="card" key={p.id}>
            <h3>{p.name}</h3>
            <p className="price">Rs {p.price}<span className="muted"> {p.per}</span></p>
            {p.yearly && <p className="muted">Rs {p.yearly}/year (save 2 months)</p>}
            <ul>{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
            <p><button className="btn btn-small" onClick={() => subscribe(p.id)}>{user && user.plan === p.id ? "Your current plan ✓" : "Choose " + p.name}</button></p>
          </div>
        ))}
      </div>
      <div className="card" style={{ borderColor: "var(--gold)", background: "#fffdf5" }}>
        <h3>Emergency takedown — Rs 1,999 per link</h3>
        <p>One leaked video or link, removed on priority. Full cleanup up to 10 links: Rs 4,999.</p>
        <p><button className="btn btn-gold" onClick={emergency}>Order emergency takedown — Rs 1,999</button> <Link className="btn btn-ghost" href="/report">Report the link first</Link></p>
      </div>
      <h2>Billing history</h2>
      {db.subscriptions.length === 0 ? <p>No orders yet.</p> : (
        <table><thead><tr><th>Order</th><th>Plan</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead>
        <tbody>{db.subscriptions.map((s) => (
          <tr key={s.id}><td>{s.id}</td><td>{s.plan === "emergency" ? "Emergency takedown" : (PLANS[s.plan] ? PLANS[s.plan].name : s.plan)}</td><td>Rs {s.amount}</td><td><span className="badge badge-pending">{s.status}</span></td><td>{new Date(s.createdAt).toLocaleDateString("en-IN")}</td></tr>
        ))}</tbody></table>
      )}
      <p className="muted">UPI / Razorpay will be connected later. Until then, paid plans are activated only after manual payment confirmation.</p>
    </div></section>
  );
}
