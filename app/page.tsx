 "use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Section = "overview" | "subjects" | "schedule" | "tests" | "notes" | "lectures" | "chat" | "progress" | "settings";
type Message = { id: number; author: string; text: string; time: string };

const nav: { id: Section; icon: string; label: string }[] = [
  { id: "overview", icon: "⌂", label: "Overview" },
  { id: "subjects", icon: "▤", label: "My subjects" },
  { id: "schedule", icon: "▦", label: "My schedule" },
  { id: "tests", icon: "✓", label: "Tests & exams" },
  { id: "notes", icon: "✎", label: "Notes" },
  { id: "lectures", icon: "▷", label: "Lectures" },
  { id: "chat", icon: "☷", label: "Group chat" },
  { id: "progress", icon: "◷", label: "Progress" },
  { id: "settings", icon: "⚙", label: "Settings" }
];

export default function Home() {
  const [section, setSection] = useState<Section>("overview");
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [stream, setStream] = useState("ICS");
  const [fscTrack, setFscTrack] = useState("Pre-Medical");
  const [subjects, setSubjects] = useState<string[]>([]);
  const [subjectInput, setSubjectInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageInput, setMessageInput] = useState("");
  const [displayName, setDisplayName] = useState("Student");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [authMessage, setAuthMessage] = useState("");
  const [chatNotice, setChatNotice] = useState("Connect Supabase to enable shared group chat between accounts.");

  useEffect(() => {
    const savedTheme = localStorage.getItem("studyhub-theme");
    if (savedTheme === "light" || savedTheme === "dark") setTheme(savedTheme);
    const savedSubjects = localStorage.getItem("studyhub-subjects");
    if (savedSubjects) setSubjects(JSON.parse(savedSubjects));
    if (supabase) {
      supabase.auth.getSession().then(({ data }) => setUserEmail(data.session?.user.email ?? null));
      const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => setUserEmail(session?.user.email ?? null));
      return () => listener.subscription.unsubscribe();
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("studyhub-theme", theme);
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    localStorage.setItem("studyhub-subjects", JSON.stringify(subjects));
  }, [subjects]);

  async function signIn(mode: "login" | "signup") {
    if (!supabase) {
      setAuthMessage("Supabase is not connected yet. We'll connect it in the setup step.");
      return;
    }
    const result = mode === "signup"
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });
    setAuthMessage(result.error?.message ?? (mode === "signup" ? "Check your email to confirm your account." : "Signed in."));
  }

  async function signOut() {
    if (supabase) await supabase.auth.signOut();
  }

  async function sendMessage() {
    if (!messageInput.trim()) return;
    if (!supabase || !userEmail) {
      setChatNotice("Sign in and connect Supabase to send messages to everyone in your group.");
      return;
    }
    const { error } = await supabase.from("chat_messages").insert({ room: "general", content: messageInput.trim() });
    if (error) setChatNotice(error.message);
    else setMessageInput("");
  }

  useEffect(() => {
  
  useEffect(() => {
    if (!supabase || !userEmail || section !== "chat") return;

    let active = true;

    const load = async () => {
      const { data, error } = await supabase
        .from("chat_messages")
        .select("id, content, created_at, user_id")
        .eq("room", "general")
        .order("created_at", { ascending: true })
        .limit(100);

      if (!active) return;

      if (error) {
        setChatNotice("Chat setup is not complete yet. Run the supplied Supabase SQL setup.");
      } else {
        const { data: authData } = await supabase.auth.getUser();

        setMessages((data ?? []).map((m: any) => ({
          id: m.id,
          author: m.user_id === authData.user?.id ? "You" : "Member",
          text: m.content,
          time: new Date(m.created_at).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit"
          })
        })));
      }
    };

    load();

    const channel = supabase
      .channel("studyhub-general-chat")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "chat_messages",
          filter: "room=eq.general"
        },
        () => load()
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [userEmail, section]);

    let active = true;
    const load = async () => {
  const load = async () => {
  if (!supabase) {
    setChatNotice("Supabase connection is not configured.");
    return;
  }

  const { data, error } = await supabase
    .from("chat_messages")
    .select("id, content, created_at, user_id")
    .eq("room", "general")
    .order("created_at", { ascending: true })
    .limit(100);

  if (!active) return;

  if (error) {
    setChatNotice("Chat setup is not complete yet. Run the supplied Supabase SQL setup.");
  } else {
    const { data: authData } = await supabase.auth.getUser();

    setMessages((data ?? []).map((m: any) => ({
      id: m.id,
      author: m.user_id === authData.user?.id ? "You" : "Member",
      text: m.content,
      time: new Date(m.created_at).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit"
      })
    })));
  }
};
    load();
    const channel = supabase.channel("studyhub-general-chat").on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages", filter: "room=eq.general" }, () => load()).subscribe();
    return () => { active = false; supabase.removeChannel(channel); };
  }, [userEmail, section]);

  const title = nav.find(n => n.id === section)?.label ?? "Overview";

  return (
    <main className="shell" data-theme={theme}>
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark">S</div><div><strong>StudyHub</strong><small>LEARN YOUR WAY</small></div></div>
        <div className="profile"><div className="avatar">✦</div><div><b>{displayName}</b><small>{userEmail ?? "Guest workspace"}</small></div></div>
        <div className="nav-label">WORKSPACE</div>
        <nav>{nav.map(item => <button key={item.id} className={section === item.id ? "nav-item active" : "nav-item"} onClick={() => setSection(item.id)}><span>{item.icon}</span>{item.label}{item.id === "chat" && <i>NEW</i>}</button>)}</nav>
        <div className="sidebar-bottom"><div className="mini-card"><span>✧</span><b>Your pace, your plan.</b><small>Build a routine that works for you.</small></div><button className="theme-toggle" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>{theme === "dark" ? "☀ Switch to light" : "☾ Switch to dark"}</button></div>
      </aside>

      <section className="workspace">
        <header className="topbar"><div><span className="eyebrow">YOUR LEARNING SPACE</span><h1>{title}</h1></div><div className="top-actions"><span className="status-dot"></span><span className="signed">{userEmail ?? "Not signed in"}</span>{userEmail ? <button className="outline-btn" onClick={signOut}>Sign out</button> : <button className="outline-btn" onClick={() => setSection("settings")}>Set up account</button>}</div></header>

        {section === "overview" && <div className="content">
          <div className="welcome"><div><span className="eyebrow">WELCOME TO YOUR SPACE</span><h2>Make today count<span>.</span></h2><p>A calmer place to learn, revise and keep track of what matters.</p></div><div className="welcome-art">✦</div></div>
          <div className="stream-panel"><div><b>Choose your study stream</b><p>Change this whenever you need.</p></div><div className="stream-controls"><button className={stream === "ICS" ? "pill selected" : "pill"} onClick={() => setStream("ICS")}>ICS</button><button className={stream === "FSc" ? "pill selected" : "pill"} onClick={() => setStream("FSc")}>FSc</button>{stream === "FSc" && <select value={fscTrack} onChange={e => setFscTrack(e.target.value)}><option>Pre-Medical</option><option>Pre-Engineering</option></select>}</div></div>
          <div className="stat-grid"><div className="stat-card"><span>SUBJECTS</span><strong>{subjects.length}</strong><small>Chosen by you</small></div><div className="stat-card"><span>STUDY STREAM</span><strong>{stream}</strong><small>{stream === "FSc" ? fscTrack : "Computer Science"}</small></div><div className="stat-card"><span>GROUP CHAT</span><strong>01</strong><small>General study room</small></div></div>
          <div className="section-heading"><div><h3>Your workspace</h3><p>Choose a space to get started.</p></div></div>
          <div className="tile-grid">{nav.filter(n => n.id !== "overview" && n.id !== "settings").map(n => <button className="feature-tile" key={n.id} onClick={() => setSection(n.id)}><span className="tile-icon">{n.icon}</span><b>{n.label}</b><small>Open workspace <span>↗</span></small></button>)}</div>
        </div>}

        {section === "subjects" && <div className="content"><div className="intro-card"><h2>Your subjects, your choice.</h2><p>Add only the subjects you want to study. Nothing is pre-selected.</p></div><form className="add-row" onSubmit={e => { e.preventDefault(); if (subjectInput.trim() && !subjects.includes(subjectInput.trim())) setSubjects([...subjects, subjectInput.trim()]); setSubjectInput(""); }}><input value={subjectInput} onChange={e => setSubjectInput(e.target.value)} placeholder="Enter a subject name..." /><button className="primary-btn">Add subject</button></form><div className="subject-list">{subjects.length ? subjects.map(s => <div className="subject-row" key={s}><span>▤</span><b>{s}</b><button onClick={() => setSubjects(subjects.filter(x => x !== s))}>Remove</button></div>) : <div className="empty-state">Your subject list is empty. Add your first subject above.</div>}</div></div>}

        {section === "schedule" && <div className="content"><div className="intro-card"><h2>Your timetable, your rules.</h2><p>Plan your own sessions. Your schedule starts empty.</p></div><div className="empty-state">Your calendar will appear here. Add timetable planning in the next build stage.</div></div>}

        {section === "tests" && <div className="content"><div className="intro-card"><h2>Tests & exams</h2><p>Practice and review your learning.</p></div><div className="empty-state">Your chapter tests, MCQs and mock exams will live here.</div></div>}

        {section === "notes" && <div className="content"><div className="intro-card"><h2>Your notes library</h2><p>Keep your study material organized.</p></div><div className="empty-state">Your notes workspace is ready for the next build stage.</div></div>}

        {section === "lectures" && <div className="content"><div className="intro-card"><h2>Lectures</h2><p>Keep recorded lessons in one place.</p></div><div className="empty-state">Lecture library and resource links will be added in the next build stage.</div></div>}

        {section === "chat" && <div className="content chat-layout"><div className="chat-sidebar"><span className="eyebrow">STUDY ROOMS</span><button className="room active"># General</button><button className="room" onClick={() => setChatNotice("Subject rooms can be added after the general room is connected.")}># ICS & FSc</button><button className="room" onClick={() => setChatNotice("Create private study groups in a later build stage.")}>＋ Create a group</button></div><div className="chat-main"><div className="chat-head"><div><h2>General study room</h2><p>Discuss questions and share learning resources.</p></div><span className="member-count">● Study community</span></div><div className="messages">{messages.length ? messages.map(m => <div className="message" key={m.id}><div className="message-avatar">{m.author.slice(0,1)}</div><div><div className="message-meta"><b>{m.author}</b><small>{m.time}</small></div><p>{m.text}</p></div></div>) : <div className="empty-chat"><div>☷</div><b>Your group conversation starts here.</b><p>Connect your Supabase project and sign in to send shared messages.</p></div>}</div><div className="chat-notice">{chatNotice}</div><form className="message-form" onSubmit={e => { e.preventDefault(); sendMessage(); }}><input value={messageInput} onChange={e => setMessageInput(e.target.value)} placeholder="Write a message..." /><button className="primary-btn">Send ↗</button></form></div></div>}

        {section === "progress" && <div className="content"><div className="intro-card"><h2>Your progress, clearly.</h2><p>Track your learning over time without preset targets.</p></div><div className="stat-grid"><div className="stat-card"><span>SUBJECTS ADDED</span><strong>{subjects.length}</strong><small>Across your workspace</small></div><div className="stat-card"><span>STREAK</span><strong>—</strong><small>Not started yet</small></div><div className="stat-card"><span>XP</span><strong>0</strong><small>Earn as you learn</small></div></div></div>}

        {section === "settings" && <div className="content"><div className="intro-card"><h2>Account & preferences</h2><p>Sign in to use shared features such as group chat.</p></div><div className="auth-card"><label>Email address<input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" /></label><label>Password<input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 6 characters" /></label><div className="auth-actions"><button className="primary-btn" onClick={() => signIn("signup")}>Create account</button><button className="outline-btn" onClick={() => signIn("login")}>Sign in</button></div><p className="form-message">{authMessage}</p><small>Authentication becomes active after adding your Supabase project keys.</small></div></div>}
        <footer>STUDYHUB · A SPACE TO LEARN YOUR WAY</footer>
      </section>
    </main>
  );
}
