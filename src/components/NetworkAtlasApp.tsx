"use client";

import React, { useEffect, useMemo, useState } from "react";
import rawAtlas from "@/data/network_atlas.json";

type TabKey = "contacts" | "aid" | "timeline";
type ContactStatus = "Not Started" | "Email Sent" | "Meeting Scheduled" | "Met / Active" | "Mentor / LOR";

interface ContactItem {
  id: string;
  horizon: string;
  name: string;
  role_org: string;
  when: string;
  why: string;
  how: string;
  script: string;
}

const STATUSES: ContactStatus[] = ["Not Started", "Email Sent", "Meeting Scheduled", "Met / Active", "Mentor / LOR"];
const LOCAL_KEY = "aw_v4000_network_atlas_local_v1";

export default function NetworkAtlasApp() {
  const [tab, setTab] = useState<TabKey>("contacts");
  const [search, setSearch] = useState("");
  const [horizonFilter, setHorizonFilter] = useState("all");
  const [statuses, setStatuses] = useState<Record<string, ContactStatus>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [customContacts, setCustomContacts] = useState<ContactItem[]>([]);
  const [saveMsg, setSaveMsg] = useState("");

  // New contact fields
  const [newName, setNewName] = useState("");
  const [newHorizon, setNewHorizon] = useState("Horizon 0: Summer 2027 & Deferral Launch");
  const [newRole, setNewRole] = useState("");
  const [newWhen, setNewWhen] = useState("");
  const [newWhy, setNewWhy] = useState("");
  const [newHow, setNewHow] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/state", { cache: "no-store" });
        if (res.ok) {
          const d = await res.json();
          setStatuses(d.statuses || {});
          setNotes(d.notes || {});
          setCustomContacts(d.customContacts || []);
          return;
        }
      } catch {
        // fallback to local
      }
      try {
        const local = localStorage.getItem(LOCAL_KEY);
        if (local) {
          const parsed = JSON.parse(local);
          setStatuses(parsed.statuses || {});
          setNotes(parsed.notes || {});
          setCustomContacts(parsed.customContacts || []);
        }
      } catch {
        // ignore
      }
    })();
  }, []);

  const persistAll = async (
    nextStatuses: Record<string, ContactStatus>,
    nextNotes: Record<string, string>,
    nextCustom: ContactItem[]
  ) => {
    setStatuses(nextStatuses);
    setNotes(nextNotes);
    setCustomContacts(nextCustom);
    const payload = { statuses: nextStatuses, notes: nextNotes, customContacts: nextCustom };
    try {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(payload));
    } catch {
      // ignore
    }
    try {
      setSaveMsg("Saving...");
      const res = await fetch("/api/state", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      setSaveMsg(res.ok ? "Saved privately" : "Saved locally");
    } catch {
      setSaveMsg("Saved locally");
    }
  };

  const allContacts: ContactItem[] = useMemo(
    () => [...customContacts, ...rawAtlas.contacts],
    [customContacts]
  );

  const horizons = useMemo(
    () => Array.from(new Set(allContacts.map((c) => c.horizon))),
    [allContacts]
  );

  const filteredContacts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allContacts.filter((c) => {
      if (horizonFilter !== "all" && c.horizon !== horizonFilter) return false;
      if (!q) return true;
      return JSON.stringify(c).toLowerCase().includes(q) || (notes[c.id] || "").toLowerCase().includes(q);
    });
  }, [allContacts, horizonFilter, search, notes]);

  const addCustomContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const item: ContactItem = {
      id: `USER-NET-${Date.now()}`,
      horizon: newHorizon,
      name: newName.trim(),
      role_org: newRole.trim() || "Custom Contact",
      when: newWhen.trim() || "Upcoming",
      why: newWhy.trim() || "Strategic mentorship / collaboration",
      how: newHow.trim() || "Concise tailored email + follow-up",
      script: "",
    };
    persistAll(statuses, notes, [item, ...customContacts]);
    setNewName("");
    setNewRole("");
    setNewWhen("");
    setNewWhy("");
    setNewHow("");
  };

  return (
    <div style={{ maxWidth: 1320, margin: "0 auto", padding: "24px 20px 64px" }}>
      <header
        style={{
          background: "linear-gradient(135deg, #111b2e 0%, #192642 100%)",
          border: "1px solid var(--border)",
          borderRadius: 14,
          padding: "22px 24px",
          marginBottom: 20,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: "var(--gold)", letterSpacing: "0.08em", textTransform: "uppercase" }}>
              AxiomWeave v4000 Strategic CRM
            </div>
            <h1 style={{ margin: "6px 0 4px", fontSize: 25, fontWeight: 800 }}>{rawAtlas.meta.title}</h1>
            <p style={{ margin: 0, fontSize: 13, color: "var(--muted)" }}>{rawAtlas.meta.subtitle}</p>
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            {saveMsg && <span style={{ fontSize: 12, color: "var(--green)" }}>{saveMsg}</span>}
            <button
              onClick={async () => {
                await fetch("/api/auth/logout", { method: "POST" });
                window.location.href = "/login";
              }}
              style={{
                background: "var(--panel2)", color: "var(--text)", border: "1px solid var(--border)",
                padding: "8px 14px", borderRadius: 8, fontSize: 12, fontWeight: 600,
              }}
            >
              Sign Out
            </button>
          </div>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 18, justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {(
              [
                ["contacts", `Who / When / Why / How (${allContacts.length} Targets)`],
                ["aid", "Why Columbia GS Is #1 (If Funded) vs Full-Ride Waterfall"],
                ["timeline", "Summer 2027 -> Columbia 2-Sem Break -> BioE & Nobel Roadmap"],
              ] as [TabKey, string][]
            ).map(([k, label]) => (
              <button
                key={k}
                onClick={() => setTab(k)}
                style={{
                  background: tab === k ? "var(--gold)" : "var(--panel2)",
                  color: tab === k ? "#0a0f1c" : "var(--text)",
                  border: "1px solid var(--border)",
                  borderRadius: 8,
                  padding: "9px 14px",
                  fontSize: 13,
                  fontWeight: 700,
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter people, labs, notes, Yale, Stanford, Deisseroth..."
            style={{
              background: "var(--bg)", color: "var(--text)", border: "1px solid var(--border)",
              borderRadius: 8, padding: "9px 12px", minWidth: 300, fontSize: 13,
            }}
          />
        </div>
      </header>

      {tab === "contacts" && (
        <div style={{ display: "grid", gap: 16 }}>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
            <select
              value={horizonFilter}
              onChange={(e) => setHorizonFilter(e.target.value)}
              style={{ background: "var(--panel)", color: "var(--text)", border: "1px solid var(--border)", borderRadius: 8, padding: "9px 12px", fontSize: 13 }}
            >
              <option value="all">All Career Horizons ({allContacts.length})</option>
              {horizons.map((h) => (
                <option key={h} value={h}>{h}</option>
              ))}
            </select>
          </div>

          <form
            onSubmit={addCustomContact}
            style={{
              background: "var(--panel)", border: "1px solid var(--gold)", borderRadius: 12, padding: 14,
              display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr auto", gap: 8, alignItems: "center",
            }}
          >
            <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Add person / professor / recruiter..." style={{ background: "var(--bg)", color: "var(--text)", border: "1px solid var(--border)", borderRadius: 8, padding: "8px 10px", fontSize: 13 }} />
            <input value={newRole} onChange={(e) => setNewRole(e.target.value)} placeholder="Institution / Lab / Role..." style={{ background: "var(--bg)", color: "var(--text)", border: "1px solid var(--border)", borderRadius: 8, padding: "8px 10px", fontSize: 13 }} />
            <input value={newWhen} onChange={(e) => setNewWhen(e.target.value)} placeholder="When to meet..." style={{ background: "var(--bg)", color: "var(--text)", border: "1px solid var(--border)", borderRadius: 8, padding: "8px 10px", fontSize: 13 }} />
            <input value={newWhy} onChange={(e) => setNewWhy(e.target.value)} placeholder="Why & How to build relationship..." style={{ background: "var(--bg)", color: "var(--text)", border: "1px solid var(--border)", borderRadius: 8, padding: "8px 10px", fontSize: 13 }} />
            <button type="submit" style={{ background: "var(--gold)", color: "#111", border: "none", borderRadius: 8, padding: "9px 14px", fontWeight: 800, fontSize: 13 }}>
              + Add Contact
            </button>
          </form>

          <div style={{ display: "grid", gap: 14 }}>
            {filteredContacts.map((c) => {
              const st = statuses[c.id] || "Not Started";
              return (
                <article key={c.id} style={{ background: "var(--panel)", border: "1px solid var(--border)", borderRadius: 12, padding: 16 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
                    <div>
                      <div style={{ fontSize: 11, fontWeight: 700, color: "var(--gold)" }}>{c.horizon} • {c.id}</div>
                      <h2 style={{ margin: "4px 0 2px", fontSize: 18 }}>{c.name}</h2>
                      <div style={{ fontSize: 13, color: "var(--accent)" }}>{c.role_org}</div>
                    </div>
                    <select
                      value={st}
                      onChange={(e) => persistAll({ ...statuses, [c.id]: e.target.value as ContactStatus }, notes, customContacts)}
                      style={{
                        background: "var(--panel2)", color: st === "Mentor / LOR" ? "var(--green)" : "var(--text)",
                        border: "1px solid var(--border)", borderRadius: 8, padding: "7px 10px", fontWeight: 700, fontSize: 12,
                      }}
                    >
                      {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 10, marginTop: 12, fontSize: 13 }}>
                    <div style={{ background: "var(--panel2)", padding: 10, borderRadius: 8 }}>
                      <strong style={{ color: "var(--gold)" }}>WHEN:</strong> {c.when}
                    </div>
                    <div style={{ background: "var(--panel2)", padding: 10, borderRadius: 8 }}>
                      <strong style={{ color: "var(--accent)" }}>WHY:</strong> {c.why}
                    </div>
                    <div style={{ background: "var(--panel2)", padding: 10, borderRadius: 8 }}>
                      <strong style={{ color: "var(--green)" }}>HOW TO BUILD:</strong> {c.how}
                    </div>
                  </div>

                  {c.script && (
                    <div style={{ marginTop: 10, background: "#0b1322", border: "1px solid #24324d", borderRadius: 8, padding: 10, fontSize: 12, color: "var(--muted)" }}>
                      <strong style={{ color: "var(--text)" }}>Outreach / Talking Script:</strong> {c.script}
                    </div>
                  )}

                  <div style={{ marginTop: 10 }}>
                    <textarea
                      rows={2}
                      value={notes[c.id] || ""}
                      onChange={(e) => {
                        const nextNotes = { ...notes, [c.id]: e.target.value };
                        setNotes(nextNotes);
                      }}
                      onBlur={(e) => persistAll(statuses, { ...notes, [c.id]: e.target.value }, customContacts)}
                      placeholder="Private meeting notes, dates emailed, warm intros, follow-up reminders (auto-saves on blur)..."
                      style={{
                        width: "100%", background: "var(--bg)", color: "var(--text)", border: "1px solid var(--border)",
                        borderRadius: 8, padding: "8px 10px", fontSize: 12,
                      }}
                    />
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {tab === "aid" && (
        <div style={{ display: "grid", gap: 16 }}>
          <section style={{ background: "#1b1620", border: "1px solid var(--red)", borderRadius: 12, padding: 16 }}>
            <h2 style={{ margin: "0 0 8px", fontSize: 18, color: "var(--red)" }}>
              Why Columbia GS Ranked #1 If Funded — And Why Yale EWSP / Princeton Take #1 If Columbia Aid Falls Short
            </h2>
            <p style={{ margin: "0 0 8px", fontSize: 14 }}><strong>If-Funded #1 Case:</strong> {rawAtlas.aid_reality_audit.why_columbia_was_1_if_funded}</p>
            <p style={{ margin: 0, fontSize: 14 }}><strong>Financial Reality &amp; Pivot Rule:</strong> {rawAtlas.aid_reality_audit.critical_financial_gap}</p>
          </section>

          <div style={{ display: "grid", gap: 12 }}>
            {rawAtlas.aid_reality_audit.full_ride_waterfall.map((s) => (
              <div key={s.rank} style={{ background: "var(--panel)", border: "1px solid var(--border)", borderRadius: 12, padding: 16 }}>
                <div style={{ fontSize: 12, fontWeight: 800, color: "var(--gold)" }}>FULL-RIDE WATERFALL #{s.rank}</div>
                <h3 style={{ margin: "4px 0 6px", fontSize: 18 }}>{s.school}</h3>
                <div style={{ fontSize: 13, color: "var(--green)", marginBottom: 4 }}><strong>Aid Guarantee:</strong> {s.aid_guarantee}</div>
                <div style={{ fontSize: 13, color: "var(--text)", marginBottom: 4 }}><strong>SIEPR / Fed / Stanford PhD+BioE Fit:</strong> {s.why_best_full_ride}</div>
                <div style={{ fontSize: 12, color: "var(--accent)" }}><strong>Deferral / SV Academy Compatibility:</strong> {s.deferral_compatibility}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "timeline" && (
        <div style={{ display: "grid", gap: 14 }}>
          {rawAtlas.timeline_starting_summer_2027.map((ph, idx) => (
            <section key={idx} style={{ background: "var(--panel)", border: "1px solid var(--border)", borderRadius: 12, padding: 16 }}>
              <h2 style={{ margin: "0 0 10px", fontSize: 18, color: "var(--gold)" }}>{ph.phase}</h2>
              <ul style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 6, fontSize: 14 }}>
                {ph.actions.map((a, ai) => <li key={ai}>{a}</li>)}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
