"use client";

/* eslint-disable @next/next/no-img-element -- previews of uploaded or local images */

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { resetSectionAction, saveSectionAction } from "@/app/admin/actions";
import { MediaPicker } from "@/components/admin/MediaPicker";
import type { SectionStatus } from "@/lib/server/site-content";
import type { SiteContent } from "@/lib/site-content/schema";

type ShowroomPage = SiteContent["showroomPage"];
type Person = ShowroomPage["founder"];
type Pillar = ShowroomPage["pillar1"];

function PhotoBox({
  label,
  src,
  onPick,
}: {
  label: string;
  src: string;
  onPick: (url: string) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="adm-field">
      <label>{label}</label>
      <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
        <div
          style={{
            width: "96px",
            height: "110px",
            borderRadius: "8px",
            overflow: "hidden",
            border: "1px solid var(--adm-border)",
            background: "#f2efe9",
            flexShrink: 0,
          }}
        >
          {src ? (
            <img src={src} alt={label} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top center" }} />
          ) : null}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
          <button type="button" className="adm-btn adm-btn--ghost" onClick={() => setOpen(true)}>
            Upload / Change photo
          </button>
          <small className="adm-muted">Pick from Media library or upload a new photo</small>
        </div>
      </div>
      {open && (
        <MediaPicker
          kind="IMAGE"
          onSelect={(url) => {
            onPick(url);
            setOpen(false);
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}

export function AboutEditor({
  initial,
  status,
}: {
  initial: ShowroomPage;
  status: SectionStatus;
}) {
  const router = useRouter();
  const [data, setData] = useState<ShowroomPage>(initial);
  const [saved, setSaved] = useState<ShowroomPage>(initial);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const dirty = JSON.stringify(data) !== JSON.stringify(saved);

  const save = () =>
    startTransition(async () => {
      const result = await saveSectionAction("showroomPage", data);
      if (result.ok) {
        setSaved(data);
        setMessage({ kind: "ok", text: "Published! Your About page (/furniture-showroom-kurnool) is now updated." });
        router.refresh();
      } else {
        setMessage({ kind: "error", text: result.message });
      }
    });

  const reset = () => {
    if (!confirm("Reset the About page to the original website design? Your edits will be removed.")) return;
    startTransition(async () => {
      const result = await resetSectionAction("showroomPage");
      if (result.ok) {
        window.location.reload();
      } else {
        setMessage({ kind: "error", text: result.message });
      }
    });
  };

  const updatePerson = (key: "founder" | "ceo", patch: Partial<Person>) =>
    setData((d) => ({ ...d, [key]: { ...d[key], ...patch } }));

  const updatePillar = (key: "pillar1" | "pillar2" | "pillar3" | "pillar4", patch: Partial<Pillar>) =>
    setData((d) => ({ ...d, [key]: { ...d[key], ...patch } }));

  const updateMetric = (index: number, patch: { eyebrow?: string; title?: string }) =>
    setData((d) => ({
      ...d,
      metrics: d.metrics.map((m, i) => (i === index ? { ...m, ...patch } : m)),
    }));

  return (
    <div className="adm-editor">
      <header className="adm-page-head adm-sticky">
        <div>
          <h1>About Page Editor</h1>
          <p className="adm-muted">
            Edit the Founder &amp; CEO photos, Our Story text, and 4 Core Pillars.
            {" · "}
            {status
              ? `Edited ${new Date(status.updatedAt).toLocaleString("en-IN")}${status.updatedBy ? ` by ${status.updatedBy}` : ""}`
              : "Showing the original design"}
          </p>
        </div>
        <span className="adm-row">
          <a href="/furniture-showroom-kurnool" target="_blank" rel="noreferrer" className="adm-btn adm-btn--ghost">
            View About page ↗
          </a>
          {status && (
            <button type="button" className="adm-btn adm-btn--ghost" disabled={pending} onClick={reset}>
              Reset to original
            </button>
          )}
          <button type="button" className="adm-btn adm-btn--ghost" disabled={!dirty || pending} onClick={() => setData(saved)}>
            Discard
          </button>
          <button type="button" className="adm-btn adm-btn--primary" disabled={!dirty || pending} onClick={save}>
            {pending ? "Saving…" : "Save & publish"}
          </button>
        </span>
      </header>

      {message && (
        <p className={`adm-alert adm-alert--${message.kind === "ok" ? "ok" : "error"}`} role="status">
          {message.text}
        </p>
      )}

      <div style={{ display: "grid", gap: "1.25rem" }}>
        {/* 1. OUR STORY & LEADERSHIP PHOTOS */}
        <section className="adm-card" style={{ display: "grid", gap: "1.1rem" }}>
          <div>
            <h2>1. Top Heading &amp; Leadership Photos</h2>
            <p className="adm-muted">Change the main heading and upload or update the Founder and CEO photos.</p>
          </div>

          <div className="adm-field">
            <label htmlFor="about-hero-title">Main Page Heading</label>
            <input
              id="about-hero-title"
              type="text"
              value={data.heroTitle}
              onChange={(e) => setData((d) => ({ ...d, heroTitle: e.target.value }))}
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1rem" }}>
            {(
              [
                { key: "founder", heading: "Left Photo — Founder / Managing Director" },
                { key: "ceo", heading: "Right Photo — CEO" },
              ] as const
            ).map(({ key, heading }) => {
              const person = data[key];
              return (
                <div
                  key={key}
                  style={{
                    padding: "1rem",
                    borderRadius: "10px",
                    border: "1px solid var(--adm-border)",
                    background: "var(--adm-bg)",
                    display: "grid",
                    gap: "0.85rem",
                  }}
                >
                  <strong style={{ fontSize: "0.95rem", color: "var(--adm-navy)" }}>{heading}</strong>
                  <PhotoBox
                    label="Photo"
                    src={person.image.src}
                    onPick={(url) =>
                      updatePerson(key, {
                        image: { src: url, alt: person.image.alt || `${person.name} - ${person.role}` },
                      })
                    }
                  />
                  <div className="adm-field">
                    <label htmlFor={`about-${key}-name`}>Full Name</label>
                    <input
                      id={`about-${key}-name`}
                      type="text"
                      value={person.name}
                      onChange={(e) => updatePerson(key, { name: e.target.value })}
                    />
                  </div>
                  <div className="adm-field">
                    <label htmlFor={`about-${key}-role`}>Role / Title</label>
                    <input
                      id={`about-${key}-role`}
                      type="text"
                      value={person.role}
                      onChange={(e) => updatePerson(key, { role: e.target.value })}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 2. STORY CARD BELOW PHOTOS */}
        <section className="adm-card" style={{ display: "grid", gap: "1.1rem" }}>
          <div>
            <h2>2. Story Box (Content Below Photos)</h2>
            <p className="adm-muted">Edit the intro line, story paragraphs, quote, and 3 highlights.</p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "140px 1fr", gap: "1rem" }}>
            <div className="adm-field">
              <label htmlFor="about-monogram">Badge Letters</label>
              <input
                id="about-monogram"
                type="text"
                value={data.monogram}
                onChange={(e) => setData((d) => ({ ...d, monogram: e.target.value }))}
              />
            </div>
            <div className="adm-field">
              <label htmlFor="about-lead-bold">Company Name (Bold)</label>
              <input
                id="about-lead-bold"
                type="text"
                value={data.leadBold}
                onChange={(e) => setData((d) => ({ ...d, leadBold: e.target.value }))}
              />
            </div>
          </div>

          <div className="adm-field">
            <label htmlFor="about-lead-text">Opening Sentence</label>
            <textarea
              id="about-lead-text"
              rows={2}
              value={data.leadText}
              onChange={(e) => setData((d) => ({ ...d, leadText: e.target.value }))}
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1rem" }}>
            <div style={{ display: "grid", gap: "0.85rem" }}>
              <div className="adm-field">
                <label htmlFor="about-p1">Left Side — Paragraph 1</label>
                <textarea
                  id="about-p1"
                  rows={4}
                  value={data.storyParagraph1}
                  onChange={(e) => setData((d) => ({ ...d, storyParagraph1: e.target.value }))}
                />
              </div>
              <div className="adm-field">
                <label htmlFor="about-p2">Left Side — Paragraph 2</label>
                <textarea
                  id="about-p2"
                  rows={4}
                  value={data.storyParagraph2}
                  onChange={(e) => setData((d) => ({ ...d, storyParagraph2: e.target.value }))}
                />
              </div>
            </div>

            <div style={{ display: "grid", gap: "0.85rem", alignContent: "start" }}>
              <div className="adm-field">
                <label htmlFor="about-quote">Right Side — Main Quote</label>
                <textarea
                  id="about-quote"
                  rows={4}
                  value={data.quoteHeading}
                  onChange={(e) => setData((d) => ({ ...d, quoteHeading: e.target.value }))}
                />
              </div>
              <div className="adm-field">
                <label htmlFor="about-quote-sub">Right Side — Short Note Below Quote</label>
                <textarea
                  id="about-quote-sub"
                  rows={3}
                  value={data.quoteText}
                  onChange={(e) => setData((d) => ({ ...d, quoteText: e.target.value }))}
                />
              </div>
            </div>
          </div>

          <div>
            <strong style={{ display: "block", marginBottom: "0.5rem", fontSize: "0.9rem" }}>3 Key Highlights</strong>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "0.85rem" }}>
              {data.metrics.map((m, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: "0.85rem",
                    borderRadius: "8px",
                    border: "1px solid var(--adm-border)",
                    background: "var(--adm-bg)",
                    display: "grid",
                    gap: "0.6rem",
                  }}
                >
                  <div className="adm-field">
                    <label htmlFor={`metric-eyebrow-${idx}`}>Highlight {idx + 1} — Small Label</label>
                    <input
                      id={`metric-eyebrow-${idx}`}
                      type="text"
                      value={m.eyebrow}
                      onChange={(e) => updateMetric(idx, { eyebrow: e.target.value })}
                    />
                  </div>
                  <div className="adm-field">
                    <label htmlFor={`metric-title-${idx}`}>Highlight {idx + 1} — Main Text</label>
                    <input
                      id={`metric-title-${idx}`}
                      type="text"
                      value={m.title}
                      onChange={(e) => updateMetric(idx, { title: e.target.value })}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "0.85rem" }}>
            <div className="adm-field">
              <label htmlFor="about-signoff-title">Bottom Left Title</label>
              <input
                id="about-signoff-title"
                type="text"
                value={data.signoffTitle}
                onChange={(e) => setData((d) => ({ ...d, signoffTitle: e.target.value }))}
              />
            </div>
            <div className="adm-field">
              <label htmlFor="about-signoff-sub">Bottom Left Subtitle</label>
              <input
                id="about-signoff-sub"
                type="text"
                value={data.signoffSubtitle}
                onChange={(e) => setData((d) => ({ ...d, signoffSubtitle: e.target.value }))}
              />
            </div>
            <div className="adm-field">
              <label htmlFor="about-signoff-btn">WhatsApp Button Text</label>
              <input
                id="about-signoff-btn"
                type="text"
                value={data.signoffButtonText}
                onChange={(e) => setData((d) => ({ ...d, signoffButtonText: e.target.value }))}
              />
            </div>
          </div>
        </section>

        {/* 3. CORE PILLARS */}
        <section className="adm-card" style={{ display: "grid", gap: "1.1rem" }}>
          <div>
            <h2>3. Core Pillars Section</h2>
            <p className="adm-muted">Edit the section heading and the 4 pillar cards with their photos.</p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "1rem" }}>
            <div className="adm-field">
              <label htmlFor="about-pillars-heading">Section Heading</label>
              <input
                id="about-pillars-heading"
                type="text"
                value={data.pillarsHeading}
                onChange={(e) => setData((d) => ({ ...d, pillarsHeading: e.target.value }))}
              />
            </div>
            <div className="adm-field">
              <label htmlFor="about-pillars-accent">Underlined Heading Part</label>
              <input
                id="about-pillars-accent"
                type="text"
                value={data.pillarsHeadingAccent}
                onChange={(e) => setData((d) => ({ ...d, pillarsHeadingAccent: e.target.value }))}
              />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1rem" }}>
            {(["pillar1", "pillar2", "pillar3", "pillar4"] as const).map((key, idx) => {
              const pillar = data[key];
              return (
                <div
                  key={key}
                  style={{
                    padding: "1rem",
                    borderRadius: "10px",
                    border: "1px solid var(--adm-border)",
                    background: "var(--adm-bg)",
                    display: "grid",
                    gap: "0.85rem",
                  }}
                >
                  <strong style={{ fontSize: "0.95rem", color: "var(--adm-navy)" }}>Pillar {idx + 1}</strong>
                  <PhotoBox
                    label="Card Photo"
                    src={pillar.image.src}
                    onPick={(url) =>
                      updatePillar(key, {
                        image: { src: url, alt: pillar.image.alt || pillar.title },
                      })
                    }
                  />
                  <div className="adm-field">
                    <label htmlFor={`about-${key}-title`}>Title</label>
                    <input
                      id={`about-${key}-title`}
                      type="text"
                      value={pillar.title}
                      onChange={(e) => updatePillar(key, { title: e.target.value })}
                    />
                  </div>
                  <div className="adm-field">
                    <label htmlFor={`about-${key}-desc`}>Short Description</label>
                    <textarea
                      id={`about-${key}-desc`}
                      rows={3}
                      value={pillar.desc}
                      onChange={(e) => updatePillar(key, { desc: e.target.value })}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
