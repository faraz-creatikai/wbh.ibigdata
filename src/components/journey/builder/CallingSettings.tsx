"use client";

import { useCallback, useEffect, useState } from "react";
import { ExternalLink, Loader2, PhoneCall, PhoneForwarded, RefreshCcw, Timer, Volume2 } from "lucide-react";
import {
  getOutreachAgents,
  getOutreachVoices,
  startOutreachCall,
  updateOutreachAgent,
} from "@/store/outreachcalling/outreachcalling";
import type { OutreachVoice, OutreachVoiceAgent } from "@/store/outreachcalling/outreachcalling.interface";

interface CallingSettingsProps {
  agentId: string;
  onSelect: (agentId: string, agentName: string) => void;
}

const field =
  "mt-1 h-9 w-full rounded-lg border border-[#DDE7F0] bg-white px-3 text-[12px] text-[#344258] outline-none focus:border-[var(--color-primary)]";
const label = "text-[11px] font-semibold text-[#536579]";
const button =
  "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[var(--color-primary)] px-3 text-[11px] font-semibold text-[var(--color-primary)] hover:bg-[var(--color-primary-lighter)] disabled:cursor-not-allowed disabled:opacity-40";

const LINKS = [
  { href: "/outreach/calling/agents", text: "Create or edit agents" },
  { href: "/outreach/calling/logs", text: "Call logs and recordings" },
  { href: "/outreach/calling/webhook", text: "After-call follow-ups" },
];

type Note = { ok: boolean; text: string } | null;

export default function CallingSettings({ agentId, onSelect }: CallingSettingsProps) {
  const [agents, setAgents] = useState<OutreachVoiceAgent[]>([]);
  const [voices, setVoices] = useState<OutreachVoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [voiceId, setVoiceId] = useState("");
  const [savingVoice, setSavingVoice] = useState(false);
  const [phone, setPhone] = useState("");
  const [calling, setCalling] = useState(false);
  const [note, setNote] = useState<Note>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const [agentsRes, voicesRes] = await Promise.all([getOutreachAgents(true), getOutreachVoices()]);
      if (agentsRes.success && agentsRes.data) setAgents(agentsRes.data);
      else setLoadError(agentsRes.message || "Could not load voice agents.");
      if (voicesRes.success && voicesRes.data) setVoices(voicesRes.data);
    } catch {
      setLoadError("Could not load voice agents.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const agent = agents.find((a) => a.id === agentId);
  const savedVoice = agent?.ttsVoiceId || "";

  // Show the chosen agent's own voice whenever the agent changes.
  useEffect(() => {
    setVoiceId(savedVoice);
    setNote(null);
  }, [agentId, savedVoice]);

  const saveVoice = async () => {
    if (!agent) return;
    if (!window.confirm(`Change the voice of "${agent.name}" everywhere it is used (campaigns, direct calls, other journeys)?`)) return;
    setSavingVoice(true);
    const res = await updateOutreachAgent(agent.id, { ttsVoiceId: voiceId });
    setSavingVoice(false);
    if (!res?.success) return setNote({ ok: false, text: res?.message || "Could not change the voice." });
    setAgents((list) => list.map((a) => (a.id === agent.id ? { ...a, ttsVoiceId: voiceId } : a)));
  };

  const cleanPhone = phone.replace(/[\s()-]/g, "");
  const phoneOk = /^\+\d{8,15}$/.test(cleanPhone);

  const testCall = async () => {
    if (!agent || !phoneOk) return;
    setCalling(true);
    setNote(null);
    const res = await startOutreachCall({
      recipientName: "Journey test",
      recipientPhone: cleanPhone,
      agentId: agent.id,
      mode: "AI",
    });
    setCalling(false);
    setNote(
      res.success
        ? { ok: true, text: "Calling your phone now." }
        : { ok: false, text: res.message || "Could not start the call." }
    );
  };

  return (
    <div className="space-y-4">
      {/* AGENT */}
      <div>
        <div className="flex items-center justify-between">
          <label className={label}>
            Voice Agent <span className="text-rose-500">*</span>
          </label>
          <button type="button" onClick={load} disabled={loading} aria-label="Reload agents" title="Reload agents" className="text-[#8293A8] hover:text-[#344258]">
            <RefreshCcw size={13} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
        <select
          className={field}
          value={agentId}
          disabled={loading}
          onChange={(e) => onSelect(e.target.value, agents.find((a) => a.id === e.target.value)?.name ?? "")}
        >
          <option value="">{loading ? "Loading agents..." : "Select a voice agent"}</option>
          {agents.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
        {loadError && <p className="mt-1 text-[10px] text-rose-600">{loadError}</p>}
        {!loading && !loadError && agentId && !agent && (
          <p className="mt-1 text-[10px] text-rose-600">The saved agent is no longer active. Choose another.</p>
        )}
        {!agentId && <p className="mt-1 text-[10px] text-[#8293A8]">Without an agent, this step is skipped.</p>}
      </div>

      {agent && (
        <>
          {/* AGENT DETAILS */}
          <div className="space-y-1.5 rounded-lg border border-[#DDE7F0] bg-[#F8FAFC] p-3 text-[11px] text-[#536579]">
            <p>Language: <span className="font-semibold">{agent.language}</span></p>
            <p className="flex items-center gap-1.5">
              <PhoneForwarded size={12} />
              {agent.transferNumber ? `Transfers to ${agent.transferNumber}` : "No call transfer"}
            </p>
            <p className="flex items-center gap-1.5">
              <Timer size={12} />
              {agent.maxCallDurationSec ? `Ends after ${agent.maxCallDurationSec}s` : "No time limit"}
            </p>
          </div>

          {/* VOICE */}
          <div>
            <label className={label}>
              <Volume2 size={12} className="mr-1 inline" />
              Voice
            </label>
            <select className={field} value={voiceId} onChange={(e) => setVoiceId(e.target.value)}>
              {!voices.some((v) => v.id === voiceId) && <option value={voiceId}>{voiceId || "Default voice"}</option>}
              {voices.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({v.language}, {v.model})
                </option>
              ))}
            </select>
            {voiceId !== savedVoice && (
              <button type="button" onClick={saveVoice} disabled={savingVoice} className={`${button} mt-2 w-full`}>
                {savingVoice && <Loader2 size={13} className="animate-spin" />}
                Save voice to this agent
              </button>
            )}
          </div>

          {/* TEST CALL */}
          <div>
            <label className={label}>Test call to your own number</label>
            <div className="flex items-end gap-2">
              <input className={field} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+919876543210" inputMode="tel" />
              <button type="button" onClick={testCall} disabled={!phoneOk || calling} className={button}>
                {calling ? <Loader2 size={13} className="animate-spin" /> : <PhoneCall size={13} />}
                Call
              </button>
            </div>
            <p className="mt-1 text-[10px] text-[#8293A8]">This is a real, billed call. Include the country code.</p>
          </div>
        </>
      )}

      {note && <p className={`text-[11px] ${note.ok ? "text-emerald-700" : "text-rose-600"}`}>{note.text}</p>}

      {/* LINKS: new tab, so unsaved journey changes are not lost */}
      <div className="space-y-1.5 border-t border-[#EDF0F4] pt-3">
        {LINKS.map((l) => (
          <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--color-primary)] hover:underline">
            <ExternalLink size={12} /> {l.text}
          </a>
        ))}
      </div>

      <p className="rounded-lg bg-[#F3F6F9] p-3 text-[10px] leading-5 text-[#536579]">
        Journey calls are placed during calling hours only. The journey moves to the next step once dialling starts.
      </p>
    </div>
  );
}