"use client";
import { useEffect, useState } from "react";
import { loadDB, saveDB, uid } from "../../lib/db";

export default function HashVault() {
  const [db, setDb] = useState(null);
  const [fileName, setFileName] = useState("");
  const [hash, setHash] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  useEffect(() => { setDb(loadDB()); }, []);

  async function onFile(e) {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    setBusy(true); setMsg(""); setFileName(f.name);
    try {
      const buf = await f.arrayBuffer();
      const digest = await crypto.subtle.digest("SHA-256", buf);
      const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
      setHash(hex);
      setMsg("Fingerprint created on your device. The original file was NOT uploaded anywhere.");
    } catch (err) {
      setMsg("Could not create the hash in this browser. Try a modern browser.");
    }
    setBusy(false);
  }

  function register() {
    if (!hash) return;
    const next = { ...db, hashes: [{ id: uid("H"), fileName: fileName || "unnamed file", hash, createdAt: new Date().toISOString(), owner: "you" }, ...db.hashes] };
    saveDB(next); setDb(next);
    setMsg("Hash registered in your Vault. If this photo or video is re-uploaded anywhere, the scan will catch it.");
    setHash(""); setFileName("");
  }

  if (!db) return <section className="section"><div className="container"><p>Loading…</p></div></section>;
  return (
    <section className="section"><div className="container">
      <h1>Hash Vault</h1>
      <p>Register your real photos and videos privately. We create a SHA-256 fingerprint <strong>on your device</strong> and store only the hash. Your original is never uploaded, never shown to anyone, and never stored on our servers.</p>
      <div className="notice"><strong>Why a hash?</strong> If the same photo or video is leaked later, the hash matches instantly — even if the file name or account is different — and the takedown starts at once. It also blocks re-uploads automatically.</div>
      {msg && <div className="success">{msg}</div>}
      <div className="card">
        <label>Choose a photo or video to fingerprint (stays on your device)</label>
        <input type="file" accept="image/*,video/*" onChange={onFile} />
        {busy && <p>Creating fingerprint…</p>}
        {hash && (
          <>
            <p><strong>File:</strong> {fileName}</p>
            <p style={{ wordBreak: "break-all" }}><strong>SHA-256:</strong> {hash}</p>
            <p><button className="btn" onClick={register}>Register this hash in my Vault</button></p>
          </>
        )}
      </div>
      <h2>Registered hashes ({db.hashes.length})</h2>
      {db.hashes.map((h) => (
        <div className="card" key={h.id}>
          <p><strong>{h.fileName}</strong> <span className="muted">· {new Date(h.createdAt).toLocaleDateString("en-IN")}</span></p>
          <p style={{ wordBreak: "break-all" }} className="muted">{h.hash}</p>
        </div>
      ))}
      {db.hashes.length === 0 && <p>No hashes registered yet.</p>}
    </div></section>
  );
}
