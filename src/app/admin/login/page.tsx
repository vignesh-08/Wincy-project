"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { ArrowLeft, LockKeyhole } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

export default function AdminLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const login = async (event: FormEvent) => {
    event.preventDefault(); setLoading(true); setError("");
    const supabase = createSupabaseBrowserClient();
    if (!supabase) { setError("Connect Supabase in .env.local before signing in to the studio."); setLoading(false); return; }
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
    if (authError) { setError(authError.message); setLoading(false); return; }
    window.location.href = "/admin";
  };
  return <main className="login-page"><Link className="brand-mark login-brand" href="/"><span>WISHE</span><i>CLOSET</i></Link><div className="login-card"><span className="login-icon"><LockKeyhole /></span><span className="eyebrow">A LITTLE SPACE BEHIND THE SCENES</span><h1>Studio sign in</h1><p>For the people who make the lovely things happen.</p><form onSubmit={login}><label>Email address<input type="email" required autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@wishecloset.com" /></label><label>Password<input type="password" required autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Your password" /></label>{error && <span className="form-notice">{error}</span>}<button className="button button-dark full-button" disabled={loading}>{loading ? "ONE MOMENT…" : "SIGN IN TO THE STUDIO"}</button></form><Link className="login-back" href="/"><ArrowLeft size={14} /> Back to the lovely things</Link></div><small>WISHE CLOSET · PRIVATE STUDIO</small></main>;
}