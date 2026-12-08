"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { loadDB, saveDB, uid } from "../../lib/db";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState("signup");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("Individual");
  const [pin, setPin] = useState("");
  const [otp, setOtp] = useState("");
  const [demoOtp, setDemoOtp] = useState("");
  const [step, setStep] = useState(1);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  function sendOtp(e) {
    e.preventDefault();
    setErr(""); setMsg("");
    if (phone.replace(/\D/g, "").length < 10) { setErr("Enter a valid 10-digit phone number."); return; }
    if (mode === "signup" && !name.trim()) { setErr("Enter your name."); return; }
    if (mode === "signup" && pin.length !== 4) { setErr("Set a 4-digit PIN."); return; }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    setDemoOtp(code);
    setStep(2);
    setMsg("Demo OTP generated. No SMS gateway is connected yet, so your code is shown on this screen.");
  }

  function verifyOtp(e) {
    e.preventDefault();
    setErr("");
    if (otp !== demoOtp) { setErr("Wrong OTP. Check the demo code shown above and try again."); return; }
    const db = loadDB();
    if (mode === "signup") {
      if (db.users.find((u) => u.phone === phone)) { setErr("An account with this phone already exists. Please login."); return; }
      const first = db.users.length === 0;
      db.users.push({ id: uid("U"), name: name.trim(), phone, pin, role, plan: "free", isAdmin: first, createdAt: new Date().toISOString() });
      db.sessionPhone = phone;
      saveDB(db);
      window.dispatchEvent(new Event("hh-auth"));
      router.push("/dashboard");
    } else {
      const u = db.users.find((x) => x.phone === phone);
      if (!u) { setErr("No account found for this phone. Please sign up first."); return; }
      if (u.pin !== pin) { setErr("Wrong PIN. Try again."); return; }
      db.sessionPhone = phone;
      saveDB(db);
      window.dispatchEvent(new Event("hh-auth"));
      router.push("/dashboard");
    }
  }

  return (
    <section className="section"><div className="container" style={{ maxWidth: 560 }}>
      <h1>{mode === "signup" ? "Create your HerHonour account" : "Login to HerHonour"}</h1>
      <p className="muted">Phone OTP + PIN. Your original photos and videos are never uploaded — only their hash is stored.</p>
      <div className="notice"><strong>Demo OTP:</strong> no SMS gateway is connected yet, so the 6-digit code will be shown on this screen after you tap “Send OTP”.</div>
      <div className="notice"><strong>First account = admin:</strong> the very first account created on this site becomes the HerHonour team admin.</div>
      {err && <div className="error">{err}</div>}
      {msg && <div className="success">{msg}</div>}
      {step === 1 ? (
        <form onSubmit={sendOtp}>
          <div>
            <button type="button" className={mode === "signup" ? "btn btn-small" : "btn btn-ghost btn-small"} onClick={() => setMode("signup")}>Sign up</button>{" "}
            <button type="button" className={mode === "login" ? "btn btn-small" : "btn btn-ghost btn-small"} onClick={() => setMode("login")}>Login</button>
          </div>
          {mode === "signup" && (<><label>Your name</label><input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ananya Sharma" /></>)}
          <label>Phone number</label>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="10-digit mobile number" inputMode="tel" />
          {mode === "signup" && (<><label>I am a</label><select value={role} onChange={(e) => setRole(e.target.value)}><option>Individual</option><option>Creator / Influencer</option><option>Actress</option><option>Agency</option></select></>)}
          <label>{mode === "signup" ? "Set a 4-digit PIN" : "Your 4-digit PIN"}</label>
          <input value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="4-digit PIN" inputMode="numeric" />
          <p style={{ marginTop: 16 }}><button className="btn" type="submit">Send OTP</button></p>
        </form>
      ) : (
        <form onSubmit={verifyOtp}>
          <div className="card" style={{ background: "#fdf6e0" }}>
            <p><strong>Your demo OTP is: {demoOtp}</strong></p>
            <p className="muted">In the live version this code will come by SMS. For now it is shown here because no SMS gateway is connected.</p>
          </div>
          <label>Enter the 6-digit OTP</label>
          <input value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="6-digit OTP" inputMode="numeric" />
          <p style={{ marginTop: 16 }}><button className="btn" type="submit">Verify &amp; continue</button>{" "}
          <button className="btn btn-ghost" type="button" onClick={() => { setStep(1); setOtp(""); }}>Change phone</button></p>
        </form>
      )}
    </div></section>
  );
}
