"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

type ChatMessage = {
  id: string;
  content: string;
  created_at: string;
  user_id: string;
};

type Section =
  | "overview"
  | "subjects"
  | "schedule"
  | "tests"
  | "notes"
  | "lectures"
  | "progress"
  | "chat"
  | "settings";

const navigation: { id: Section; label: string; icon: string }[] = [
  { id: "overview", label: "Overview", icon: "⌂" },
  { id: "subjects", label: "My subjects", icon: "▤" },
  { id: "schedule", label: "Study planner", icon: "▦" },
  { id: "tests", label: "Tests & MCQs", icon: "✓" },
  { id: "notes", label: "Notes", icon: "▧" },
  { id: "lectures", label: "Lectures", icon: "▷" },
  { id: "progress", label: "Progress", icon: "↗" },
  { id: "chat", label: "Group chat", icon: "☏" },
  { id: "settings", label: "Settings", icon: "⚙" },
];

export default function Home() {
  const [section, setSection] = useState<Section>("overview");
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [board, setBoard] = useState<"ICS" | "FSc">("ICS");
  const [fscTrack, setFscTrack] = useState<"Pre-Medical" | "Pre-Engineering">(
    "Pre-Engineering"
  );
  const [subjects, setSubjects] = useState<string[]>([]);
  const [newSubject, setNewSubject] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authNotice, setAuthNotice] = useState("");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [messageInput, setMessageInput] = useState("");
  const [chatNotice, setChatNotice] = useState("");
  const [loadingChat, setLoadingChat] = useState(false);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("studyhub-theme");
    const savedSubjects = window.localStorage.getItem("studyhub-subjects");
    const savedBoard = window.localStorage.getItem("studyhub-board");

    if (savedTheme === "light" || savedTheme === "dark") setTheme(savedTheme);
    if (savedSubjects) {
      try {
        const parsed: unknown = JSON.parse(savedSubjects);
        if (Array.isArray(parsed)) setSubjects(parsed.filter((x) => typeof x === "string"));
      } catch {
        window.localStorage.removeItem("studyhub-subjects");
      }
    }
    if (savedBoard === "ICS" || savedBoard === "FSc") setBoard(savedBoard);

    if (supabase) {
      supabase.auth.getUser().then(({ data }) => {
        setUserEmail(data.user?.email ?? "");
      });
      const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
        setUserEmail(session?.user?.email ?? "");
      });
      return () => listener.subscription.unsubscribe();
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem("studyhub-theme", theme);
  }, [theme]);

  useEffect(() => {
    window.localStorage.setItem("studyhub-subjects", JSON.stringify(subjects));
  }, [subjects]);

  useEffect(() => {
    window.localStorage.setItem("studyhub-board", board);
  }, [board]);

  useEffect(() => {
    if (!supabase || !userEmail || section !== "chat") return;

    let active = true;
    setLoadingChat(true);
    setChatNotice("");

    const loadMessages = async () => {
      const { data, error } = await supabase
        .from("chat_messages")
        .select("id, content, created_at, user_id")
        .eq("room", "general")
        .order("created_at", { ascending: true })
        .limit(100);

      if (!active) return;

      if (error) {
        setChatNotice("Couldn't load messages. Check that the chat SQL setup has been run.");
      } else {
        setChatMessages((data ?? []) as ChatMessage[]);
      }
      setLoadingChat(false);
    };

    void loadMessages();

    const channel = supabase
      .channel("studyhub-general-chat")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "chat_messages",
          filter: "room=eq.general",
        },
        () => {
          void loadMessages();
        }
      )
      .subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [userEmail, section]);

  const title = useMemo(
    () => navigation.find((item) => item.id === section)?.label ?? "Overview",
    [section]
  );

  async function signInOrSignUp(mode: "signin" | "signup") {
    if (!supabase) {
      setAuthNotice("Supabase isn't configured yet. Add the two public environment variables in Vercel.");
      return;
    }
    if (!authEmail.trim() || !authPassword) {
      setAuthNotice("Enter your email and password first.");
      return;
    }

    setAuthNotice("Please wait...");
    const result =
      mode === "signup"
        ? await supabase.auth.signUp({ email: authEmail.trim(), password: authPassword })
        : await supabase.auth.signInWithPassword({
            email: authEmail.trim(),
            password: authPassword,
          });

    if (result.error) setAuthNotice(result.error.message);
    else if (mode === "signup") {
      setAuthNotice("Account created. Check your email if confirmation is required.");
    } else {
      setAuthNotice("You're signed in.");
      setUserEmail(result.data.user?.email ?? "");
    }
  }

  async function signOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUserEmail("");
    setSection("overview");
  }

  async function sendMessage() {
    const content = messageInput.trim();
    if (!content) return;
    if (!supabase || !userEmail) {
      setChatNotice("Sign in and connect Supabase before sending messages.");
      return;
    }

    const { error } = await supabase.from("chat_messages").insert({
      room: "general",
      content,
    });

    if (error) setChatNotice(error.message);
    else setMessageInput("");
  }

  function addSubject() {
    const value = newSubject.trim();
    if (!value || subjects.some((subject) => subject.toLowerCase() === value.toLowerCase())) {
      return;
    }
    setSubjects((current) => [...current, value]);
    setNewSubject("");
  }

  return (
    <div className={`studyhub ${theme}`}>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">S</div>
          <div>
            <strong>StudyHub</strong>
            <span>YOUR STUDY SPACE</span>
          </div>
        </div>

        <div className="sidebar-label">WORKSPACE</div>
        <nav className="nav-list">
          {navigation.map((item) => (
            <button
              className={`nav-item ${section === item.id ? "active" : ""}`}
              key={item.id}
              onClick={() => setSection(item.id)}
              type="button"
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="profile-dot">{userEmail ? userEmail[0].toUpperCase() : "S"}</div>
          <div className="profile-copy">
            <strong>{userEmail || "Guest learner"}</strong>
            <span>{userEmail ? "Signed in" : "Not signed in"}</span>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div>
            <span className="eyebrow">STUDY WORKSPACE</span>
            <h1>{title}</h1>
          </div>
          <div className="topbar-actions">
            <button
              className="subtle-button"
              type="button"
              onClick={() => setTheme((current) => (current === "dark" ? "light" : "dark"))}
            >
              {theme === "dark" ? "☀ Light mode" : "☾ Dark mode"}
            </button>
            <span className="board-pill">{board}</span>
          </div>
        </header>

        {section === "overview" && (
          <section className="content-grid">
            <div className="welcome-card">
              <span className="eyebrow">YOUR LEARNING SPACE</span>
              <h2>Make today count.</h2>
              <p>Your subjects, study plans, notes and group learning, all in one place.</p>
              <button className="primary-button" onClick={() => setSection("subjects")} type="button">
                Set up my subjects →
              </button>
            </div>
            <div className="stat-card">
              <span className="eyebrow">MY SUBJECTS</span>
              <strong>{subjects.length}</strong>
              <span>Subjects you've added</span>
            </div>
            <div className="feature-card">
              <span className="feature-icon">▦</span>
              <h3>Plan your study</h3>
              <p>Create your own schedule when you're ready.</p>
              <button className="text-button" onClick={() => setSection("schedule")} type="button">Open planner →</button>
            </div>
            <div className="feature-card">
              <span className="feature-icon">☏</span>
              <h3>Study together</h3>
              <p>Join the general group chat with your account.</p>
              <button className="text-button" onClick={() => setSection("chat")} type="button">Open group chat →</button>
            </div>
          </section>
        )}

        {section === "subjects" && (
          <section className="panel">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">PERSONALISE YOUR WORKSPACE</span>
                <h2>My subjects</h2>
                <p>Add only the subjects you want to study. Nothing is preselected.</p>
              </div>
            </div>
            <div className="inline-controls">
              <label>
                Study stream
                <select value={board} onChange={(event) => setBoard(event.target.value as "ICS" | "FSc")}>
                  <option value="ICS">ICS</option>
                  <option value="FSc">FSc</option>
                </select>
              </label>
              {board === "FSc" && (
                <label>
                  FSc group
                  <select value={fscTrack} onChange={(event) => setFscTrack(event.target.value as "Pre-Medical" | "Pre-Engineering")}>
                    <option>Pre-Medical</option>
                    <option>Pre-Engineering</option>
                  </select>
                </label>
              )}
            </div>
            <div className="add-row">
              <input
                value={newSubject}
                onChange={(event) => setNewSubject(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") addSubject();
                }}
                placeholder="Enter a subject name"
              />
              <button className="primary-button" onClick={addSubject} type="button">Add subject</button>
            </div>
            {subjects.length === 0 ? (
              <div className="empty-state">
                <span>▤</span>
                <h3>Your subject list is empty</h3>
                <p>Add your first subject above. You decide what belongs here.</p>
              </div>
            ) : (
              <div className="subject-list">
                {subjects.map((subject) => (
                  <div className="subject-row" key={subject}>
                    <span>{subject}</span>
                    <button className="remove-button" onClick={() => setSubjects((items) => items.filter((x) => x !== subject))} type="button">Remove</button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {section === "chat" && (
          <section className="panel chat-panel">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">LEARN TOGETHER</span>
                <h2>General group chat</h2>
                <p>Messages are visible to signed-in members of this StudyHub project.</p>
              </div>
              <span className="online-pill">● GROUP SPACE</span>
            </div>
            {!userEmail ? (
              <div className="empty-state">
                <span>☏</span>
                <h3>Sign in to join the conversation</h3>
                <p>Open Settings to create an account or sign in.</p>
                <button className="primary-button" onClick={() => setSection("settings")} type="button">Go to settings</button>
              </div>
            ) : (
              <>
                <div className="message-list">
                  {loadingChat && <p className="muted">Loading messages...</p>}
                  {!loadingChat && chatMessages.length === 0 && (
                    <div className="empty-state compact">
                      <h3>No messages yet</h3>
                      <p>Start the conversation with a helpful study question.</p>
                    </div>
                  )}
                  {chatMessages.map((message) => (
                    <article className="message" key={message.id}>
                      <div className="message-avatar">{message.user_id ? "M" : "?"}</div>
                      <div className="message-body">
                        <div className="message-meta">
                          <strong>{message.user_id === "current-user" ? "You" : "Member"}</strong>
                          <time>{new Date(message.created_at).toLocaleString()}</time>
                        </div>
                        <p>{message.content}</p>
                      </div>
                    </article>
                  ))}
                </div>
                <div className="composer">
                  <input
                    value={messageInput}
                    onChange={(event) => setMessageInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") void sendMessage();
                    }}
                    placeholder="Write a message..."
                    maxLength={2000}
                  />
                  <button className="primary-button" onClick={() => void sendMessage()} type="button">Send</button>
                </div>
              </>
            )}
            {chatNotice && <p className="notice">{chatNotice}</p>}
          </section>
        )}

        {section === "settings" && (
          <section className="panel">
            <span className="eyebrow">ACCOUNT & PREFERENCES</span>
            <h2>Settings</h2>
            <div className="settings-card">
              <h3>Account</h3>
              {userEmail ? (
                <>
                  <p>Signed in as <strong>{userEmail}</strong></p>
                  <button className="subtle-button" onClick={() => void signOut()} type="button">Sign out</button>
                </>
              ) : (
                <>
                  <p>Create an account or sign in to use the group chat.</p>
                  <label>Email address<input type="email" value={authEmail} onChange={(event) => setAuthEmail(event.target.value)} placeholder="you@example.com" /></label>
                  <label>Password<input type="password" value={authPassword} onChange={(event) => setAuthPassword(event.target.value)} placeholder="At least 6 characters" /></label>
                  <div className="button-row">
                    <button className="primary-button" onClick={() => void signInOrSignUp("signin")} type="button">Sign in</button>
                    <button className="subtle-button" onClick={() => void signInOrSignUp("signup")} type="button">Create account</button>
                  </div>
                </>
              )}
              {authNotice && <p className="notice">{authNotice}</p>}
            </div>
            <div className="settings-card">
              <h3>Appearance</h3>
              <p>Choose the look of your workspace.</p>
              <button className="subtle-button" onClick={() => setTheme((current) => (current === "dark" ? "light" : "dark"))} type="button">
                Switch to {theme === "dark" ? "light" : "dark"} mode
              </button>
            </div>
          </section>
        )}

        {["schedule", "tests", "notes", "lectures", "progress"].includes(section) && (
          <section className="panel coming-soon">
            <span className="feature-icon">✦</span>
            <span className="eyebrow">STUDYHUB TOOLKIT</span>
            <h2>{title}</h2>
            <p>This workspace section is ready for its next build stage. Your personal targets and schedule will stay under your control.</p>
            <button className="subtle-button" onClick={() => setSection("overview")} type="button">Back to overview</button>
          </section>
        )}
      </main>
    </div>
  );
}
