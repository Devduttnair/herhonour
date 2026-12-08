"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { loadDB, saveDB, uid } from "../../lib/db";

export default function Agency() {
  const [db, setDb] = useState(null);
  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [platform, setPlatform] = useState("Instagram");
  const [followers, setFollowers] = useState("");
  const [plan, setPlan] = useState("creator");
  const [msg, setMsg] = useState("");
  useEffect(() => { setDb(loadDB()); }, []);
  if (!db) return <section className="section"><div className="container"><p>Loading…</p></div></section>;

  function add(e) {
    e.preventDefault();
    if (!name.trim() || !handle.trim()) { setMsg("Name and handle are required."); return; }
    const a = { id: uid("AR"), name: name.trim(), handle: handle.trim(), platform, followers: followers.trim() || "—", plan, status: "Monitoring", cases: 0 };
    const next = { ...db, artists: [a, ...db.artists] };
    saveDB(next); setDb(next);
    setName(""); setHandle(""); setFollowers(""); setMsg("Artist added to the roster.");
  }
  function remove(id) {
    const next = { ...db, artists: db.artists.filter((a) => a.id !== id) };
    saveDB(next); setDb(next);
  }

  return (
    <section className="section"><div className="container">
      <h1>Agency dashboard</h1>
      <p>Protect your artists from one place. Agency plan: Rs 4,999/month for 10 artists — dashboard, team login and a monthly safety report.</p>
      <div className="grid grid-3">
        <div className="card stat"><b>{db.artists.length}</b><span>artists on roster</span></div>
        <div className="card stat"><b>{db.artists.reduce((n, a) => n + a.cases, 0)}</b><span>cases across artists</span></div>
        <div className="card stat"><b>{db.cases.filter((c) => c.status === "Removed").length}</b><span>links removed</span></div>
      </div>
      {msg && <div className="success">{msg}</div>}
      <div className="card">
        <h3>Add an artist</h3>
        <form onSubmit={add}>
          <label>Artist name</label><input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ananya S." />
          <label>Handle</label><input value={handle} onChange={(e) => setHandle(e.target.value)} placeholder="@username" />
          <label>Main platform</label><select value={platform} onChange={(e) => setPlatform(e.target.value)}><option>Instagram</option><option>YouTube</option><option>X</option><option>Facebook</option></select>
          <label>Followers</label><input value={followers} onChange={(e) => setFollowers(e.target.value)} placeholder="e.g. 1.2M" />
          <label>Plan</label><select value={plan} onChange={(e) => setPlan(e.target.value)}><option value="free">Free</option><option value="creator">Creator</option><option value="star">Star</option></select>
          <p style={{ marginTop: 12 }}><button className="btn" type="submit">Add artist</button></p>
        </form>
      </div>
      <h2>Roster</h2>
      {db.artists.map((a) => (
        <div className="card" key={a.id}>
          <p><strong>{a.name}</strong> · {a.handle} · {a.platform} · {a.followers} followers</p>
          <p className="muted">Plan: {a.plan} · Status: {a.status} · Cases: {a.cases}</p>
          <p><Link className="btn btn-ghost btn-small" href="/cases">View cases</Link> <Link className="btn btn-ghost btn-small" href="/hash-vault">Hash Vault</Link> <button className="btn btn-danger btn-small" onClick={() => remove(a.id)}>Remove</button></p>
        </div>
      ))}
      <p className="muted">Demo roster data is fictional. Add your real artists after signup — their photos and videos are never uploaded, only hashes.</p>
    </div></section>
  );
}
