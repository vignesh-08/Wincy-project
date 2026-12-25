"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Heart, LogOut, Package, UserRound } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type Profile = { id: string; email: string; name: string; phone?: string };
type Mode = "signin" | "signup" | "reset" | "new-password";

export default function AccountPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [mode, setMode] = useState<Mode>("signin");
  const [form, setForm] = useState({ name: "", email: "", password: "", phone: "" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [demoMode, setDemoMode] = useState(false);
  const [isRecovery, setIsRecovery] = useState(false);

  useEffect(() => {
    const client = createSupabaseBrowserClient();
    if (!client) {
      setDemoMode(true);
      try { const saved = localStorage.getItem("wishe-demo-profile"); if (saved) setProfile(JSON.parse(saved) as Profile); } catch { /* Start signed out. */ }
      return;
    }
    client.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      const { data: details } = await client.from("profiles").select("full_name,phone").eq("id", data.user.id).maybeSingle();
      setProfile({ id: data.user.id, email: data.user.email ?? "", name: details?.full_name || String(data.user.user_metadata.full_name ?? ""), phone: details?.phone ?? "" });
    });
    const { data: listener } = client.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") { setIsRecovery(true); setMode("new-password"); }
      if (!session?.user) setProfile(null);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault(); setLoading(true); setMessage(""); setError("");
    const client = createSupabaseBrowserClient();
    if (!client) {
      if (mode === "reset") { setMessage("Demo mode has no password to reset. Connect Supabase to enable secure email recovery."); setLoading(false); return; }
      const demoProfile = { id: "local-demo", email: form.email, name: form.name || form.email.split("@")[0], phone: form.phone };
      localStorage.setItem("wishe-demo-profile", JSON.stringify(demoProfile)); setProfile(demoProfile); setLoading(false); setMessage("You’re in. This is a local demo profile, not secure account storage."); return;
    }
    if (mode === "signup") {
      const { data, error: authError } = await client.auth.signUp({ email: form.email, password: form.password, options: { data: { full_name: form.name, phone: form.phone } } });
      if (authError) setError(authError.message);
      else if (data.session) { window.location.reload(); }
      else setMessage("Check your inbox to confirm your email and finish creating your account.");
    } else if (mode === "signin") {
      const { data, error: authError } = await client.auth.signInWithPassword({ email: form.email, password: form.password });
      if (authError) setError(authError.message);
      else if (data.user) { window.location.reload(); }
    } else if (mode === "new-password") {
      const { error: authError } = await client.auth.updateUser({ password: form.password });
      if (authError) setError(authError.message);
      else { setMessage("Your password has been updated. You can sign in with it now."); setMode("signin"); setIsRecovery(false); }
    } else {
      const { error: authError } = await client.auth.resetPasswordForEmail(form.email, { redirectTo: `${window.location.origin}/account` });
      if (authError) setError(authError.message); else setMessage("If an account exists for that email, a reset link is on its way.");
    }
    setLoading(false);
  };

  const logout = async () => { const client = createSupabaseBrowserClient(); if (client) await client.auth.signOut(); else localStorage.removeItem("wishe-demo-profile"); window.location.reload(); };
  return <main className="account-page"><header className="account-header"><Link className="brand-mark" href="/"><span>WISHE</span><i>CLOSET</i><small>MADE FOR YOUR MOMENTS</small></Link><Link href="/shop" className="account-back"><ArrowLeft size={14} /> BACK TO THE LOVELY THINGS</Link></header><div className="account-content">{profile && !isRecovery ? <section className="account-profile"><span className="account-profile-icon"><UserRound size={23} /></span><span className="eyebrow">YOUR LITTLE CORNER</span><h1>Hello, {profile.name || "lovely"}.</h1><p className="account-email">{profile.email}</p>{demoMode && <p className="demo-account-note">Local demo profile · connect Supabase for secure account storage.</p>}<div className="account-shortcuts"><Link href="/shop?view=wishlist"><Heart size={17} /> Your wishlist <ArrowRight size={14} /></Link><Link href="/shop"><Package size={17} /> Order something lovely <ArrowRight size={14} /></Link></div><button className="button button-outline" onClick={logout}><LogOut size={14} /> SIGN OUT</button></section> : <section className="account-card"><span className="eyebrow">A LITTLE SPACE JUST FOR YOU</span><h1>{mode === "signup" ? "Come on in." : mode === "reset" ? "Forgot something?" : mode === "new-password" ? "A fresh start." : "Welcome back."}</h1><p>{mode === "signup" ? "Make a little account. Keep the things you love close." : mode === "reset" ? "We’ll send a little link to help you back in." : mode === "new-password" ? "Choose a new password to get back to your little corner." : "Your lovely things are right where you left them."}</p>{mode !== "reset" && mode !== "new-password" && <div className="account-tabs"><button className={mode === "signin" ? "selected" : ""} onClick={() => { setMode("signin"); setError(""); setMessage(""); }}>SIGN IN</button><button className={mode === "signup" ? "selected" : ""} onClick={() => { setMode("signup"); setError(""); setMessage(""); }}>CREATE ACCOUNT</button></div>}<form onSubmit={submit}>{mode === "signup" && <><label>Your name<input required autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label><label>Phone (optional)<input autoComplete="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label></>}{mode !== "new-password" && <label>Email address<input required type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>}{mode !== "reset" && <label>{mode === "new-password" ? "New password" : "Password"}<input required minLength={8} type="password" autoComplete={mode === "signup" || mode === "new-password" ? "new-password" : "current-password"} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /><small>At least 8 characters, please.</small></label>}{mode === "signin" && <button className="forgot-link" type="button" onClick={() => { setMode("reset"); setMessage(""); setError(""); }}>Forgot password?</button>}{error && <span className="form-notice">{error}</span>}{message && <span className="account-message">{message}</span>}{demoMode && <span className="demo-account-note">Demo mode stores only a local profile. Passwords are never saved here.</span>}<button className="button button-dark full-button" disabled={loading}>{loading ? "ONE MOMENT…" : mode === "signup" ? "CREATE MY ACCOUNT" : mode === "reset" ? "SEND RESET LINK" : mode === "new-password" ? "UPDATE PASSWORD" : "SIGN IN"} <ArrowRight size={14} /></button></form>{mode === "reset" && <button className="forgot-link reset-back" onClick={() => setMode("signin")}>Back to sign in</button>}</section>}</div><footer className="account-footer">WISHE CLOSET · THOUGHTFUL PIECES, WORN YOUR WAY</footer></main>;
}