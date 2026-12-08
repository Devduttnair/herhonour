"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { loadDB } from "../../lib/db";

function badge(status) {
  if (status === "Removed") return "badge-removed";
  if (status === "In Review") return "badge-review";
  return "badge-submitted";
}

export default function CasesPage() {
  const [db, setDb] = useState(null);
  const [filter, setFilter] = useState("All");
  useEffect(() => { setDb(loadDB()); }, []);
  if (!db) return <section className="section"><div className="container"><p>Loading…</p></div></section>;
  const list = db.cases.filter((c) => filter === "All" || c.status === filter);
  return (
    <section className="section"><div className="container">
      <h1>Takedown cases</h1>
      <p>Every case is tracked from Submitted to Removed, with proof and a full timeline.</p>
      <p>
        {["All", "Submitted", "In Review", "Removed"].map((f) => (
          <span key={f}><button className={filter === f ? "btn btn-small" : "btn btn-ghost btn-small"} onClick={() => setFilter(f)}>{f}</button> </span>
        ))}
        <Link className="btn btn-gold btn-small" href="/report" style={{ marginLeft: 8 }}>+ Report a leak</Link>
      </p>
      {list.map((c) => (
        <div className="card" key={c.id}>
          <p><strong>{c.id} — {c.title}</strong> <span className={`badge ${badge(c.status)}`}>{c.status}</span></p>
          <p className="muted">{c.type} · {c.platform} · Reported {new Date(c.createdAt).toLocaleDateString("en-IN")}</p>
          <p>{c.description}</p>
          <Link href={`/cases/${c.id}`}>Open case →</Link>
        </div>
      ))}
      {list.length === 0 && <p>No cases with this status yet.</p>}
    </div></section>
  );
}
