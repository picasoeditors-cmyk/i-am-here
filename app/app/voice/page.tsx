"use client";

import { clientPage } from "@/components/dashboard/client-page";
import { Ban, CheckCircle2, Clock, Lock, Pause, Play, ShieldAlert } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { PageHeader } from "@/components/dashboard/app-shell";
import { useToast } from "@/components/shared/toast";
import { Button, Modal } from "@/components/shared/ui";
import { Waveform } from "@/components/shared/waveform";
import { recordingActions, useActiveMemorial, useSharedState } from "@/lib/memory-service/store";
import { cn } from "@/lib/utilities";

const SPEEDS = [0.75, 1, 1.25, 1.5];

/**
 * Silent playback: no audio is ever generated. The transcript is revealed word by word at a speaking pace,
 * so a recording can be "heard" without imitating anyone's voice.
 */
const useSilentPlayback = () => {
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [wordIndex, setWordIndex] = useState(0);
  const timer = useRef<number | undefined>(undefined);
  const energyRef = useRef(0);
  const stop = () => {
    window.clearInterval(timer.current);
    energyRef.current = 0;
    setPlayingId(null);
  };
  const play = (id: string, text: string, rate: number) => {
    window.clearInterval(timer.current);
    const words = text.split(/\s+/).length;
    let i = 0;
    setPlayingId(id);
    setWordIndex(0);
    timer.current = window.setInterval(() => {
      i += 1;
      energyRef.current = 0.4 + Math.random() * 0.6;
      setWordIndex(i);
      if (i >= words) {
        window.clearInterval(timer.current);
        window.setTimeout(() => {
          energyRef.current = 0;
          setPlayingId(null);
        }, 900);
      }
    }, 380 / rate);
  };
  useEffect(() => () => window.clearInterval(timer.current), []);
  return { playingId, wordIndex, play, stop, energyRef };
};

const RECONSTRUCTION_REQUIREMENTS = [
  "Written consent from the person while alive, or from whoever holds that legal right",
  "Proof of rights to every source recording",
  "A visible disclosure on every playback",
  "Watermarking and a public way to verify synthetic audio",
  "Independent review of misuse risks",
];

function VoicePage() {
  const state = useSharedState();
  const memorial = useActiveMemorial();
  const toast = useToast();
  const { playingId, wordIndex, play, stop, energyRef } = useSilentPlayback();
  const [rate, setRate] = useState(1);
  const recordings = memorial ? state.recordings.filter((r) => r.memorialId === memorial.id) : [];
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  if (!memorial) return null;
  const selected = recordings.find((r) => r.id === selectedId) ?? recordings[0];
  const playing = !!selected && playingId === selected.id;
  const confirmRecording = recordings.find((r) => r.id === confirmId);

  return (
    <>
      <PageHeader
        eyebrow="Voice"
        title="Voice & recordings"
        description="Recordings open only when someone with the right to decide has authorised them. No voice is ever generated or imitated."
      />

      <div className="mb-8 flex items-start gap-3 rounded-2xl border border-gold/25 bg-gold/[0.05] p-4">
        <ShieldAlert className="mt-0.5 size-4 shrink-0 text-gold" />
        <p className="text-sm leading-relaxed text-cream-dim">
          <span className="text-cream">Silent playback.</span> This prototype contains no real audio and generates none. Each
          authorised recording&apos;s fictional transcript is revealed at the pace it was spoken.
        </p>
      </div>

      {selected && (
        <section className="overflow-hidden rounded-3xl border border-line-soft bg-ink-2" aria-label="Player">
          <div className="p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-muted">Now selected</p>
                <p className="mt-1 font-serif text-2xl text-cream">“{selected.title}”</p>
                <p className="mt-1 text-xs text-muted">
                  {selected.recordedOn} · {selected.durationLabel} · {selected.source}
                </p>
              </div>
              <ConsentBadge consent={selected.consent} />
            </div>
            <div className="my-8 h-28 sm:h-36">
              <Waveform variant="bars" active={playing} intensity={playing ? 0.85 : 0.22} energyRef={energyRef} seed={selected.id.length} label="Playback waveform" />
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <Button
                variant="primary"
                size="lg"
                className="size-12 px-0"
                disabled={selected.consent !== "authorised"}
                aria-label={playing ? "Stop" : "Play transcript"}
                onClick={() => (playing ? stop() : play(selected.id, selected.transcript, rate))}
              >
                {playing ? <Pause className="size-5" /> : <Play className="ml-0.5 size-5" />}
              </Button>
              <div role="radiogroup" aria-label="Playback speed" className="flex rounded-full border border-line p-1">
                {SPEEDS.map((s) => (
                  <button
                    key={s}
                    role="radio"
                    aria-checked={rate === s}
                    onClick={() => {
                      setRate(s);
                      if (playing) play(selected.id, selected.transcript, s);
                    }}
                    className={cn("rounded-full px-3 py-1 text-xs transition", rate === s ? "bg-gold text-ink" : "text-cream-dim hover:text-cream")}
                  >
                    {s}×
                  </button>
                ))}
              </div>
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-2">No audio · no voice imitation</span>
            </div>
            {selected.consent !== "authorised" && (
              <p className="mt-4 flex items-center gap-2 text-xs text-muted">
                <Lock className="size-3.5" /> Playback is locked until this recording is authorised.
              </p>
            )}
          </div>
          <div className="border-t border-line-soft bg-ink/40 p-6 sm:px-8">
            <p className="text-[11px] uppercase tracking-[0.2em] text-muted">Transcript (fictional)</p>
            <p className="mt-2 font-serif text-lg italic leading-relaxed text-cream-dim">
              “
              {selected.transcript.split(/\s+/).map((word, i) => (
                <span key={i} className={cn("transition-colors duration-500", playing && i < wordIndex ? "text-cream" : playing ? "text-muted-2" : "")}>
                  {word}{" "}
                </span>
              ))}
              ”
            </p>
          </div>
        </section>
      )}

      <section className="mt-10" aria-labelledby="recordings-title">
        <h2 id="recordings-title" className="mb-4 font-serif text-xl text-cream">
          Authorised recordings
        </h2>
        <ul className="space-y-3">
          {recordings.map((r) => (
            <li
              key={r.id}
              className={cn(
                "flex flex-col gap-4 rounded-2xl border bg-ink-2 p-4 transition sm:flex-row sm:items-center",
                selected?.id === r.id ? "border-gold/40" : "border-line-soft",
              )}
            >
              <button
                onClick={() => {
                  stop();
                  setSelectedId(r.id);
                }}
                className="flex min-w-0 flex-1 items-center gap-4 text-left"
              >
                <span className="h-10 w-24 shrink-0">
                  <Waveform variant="bars" active={false} intensity={0.4} seed={r.title.length} label="" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm text-cream">{r.title}</span>
                  <span className="block truncate text-xs text-muted">
                    {r.recordedOn} · {r.durationLabel} · from {r.contributor.name}
                  </span>
                  {r.authorisedBy && <span className="block truncate text-[11px] text-muted-2">Authorised by {r.authorisedBy}</span>}
                </span>
              </button>
              <div className="flex shrink-0 items-center gap-2">
                <ConsentBadge consent={r.consent} />
                <Button size="sm" variant="ghost" onClick={() => setConfirmId(r.id)}>
                  {r.consent === "authorised" ? "Withdraw" : "Authorise"}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10 rounded-3xl border border-dashed border-line p-6 sm:p-8" aria-labelledby="reconstruction-title">
        <div className="flex items-center gap-3">
          <Ban className="size-5 text-muted" />
          <h2 id="reconstruction-title" className="font-serif text-xl text-cream">
            Voice reconstruction — disabled
          </h2>
        </div>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
          A future version could offer a clearly disclosed synthetic voice built from authorised recordings. It is
          deliberately switched off here. Before it could ever be enabled, it would need:
        </p>
        <ul className="mt-5 grid gap-2 sm:grid-cols-2">
          {RECONSTRUCTION_REQUIREMENTS.map((req) => (
            <li key={req} className="flex items-start gap-2.5 text-sm text-cream-dim">
              <span className="mt-2 h-px w-3 shrink-0 bg-gold/60" />
              {req}
            </li>
          ))}
        </ul>
      </section>

      <Modal
        open={!!confirmRecording}
        onClose={() => setConfirmId(null)}
        title={confirmRecording?.consent === "authorised" ? "Withdraw authorisation?" : "Authorise this recording?"}
        description={
          confirmRecording?.consent === "authorised"
            ? "It will no longer be playable anywhere in the memorial. This is recorded in the consent history."
            : "Only authorise if you hold the right to decide — for example as the person themselves, or the executor of their estate."
        }
      >
        {confirmRecording && (
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={() => setConfirmId(null)}>
              Cancel
            </Button>
            <Button
              variant={confirmRecording.consent === "authorised" ? "danger" : "primary"}
              onClick={() => {
                const next = confirmRecording.consent === "authorised" ? "pending" : "authorised";
                if (playingId === confirmRecording.id) stop();
                recordingActions.setConsent(confirmRecording.id, next);
                toast({ title: next === "authorised" ? "Recording authorised" : "Authorisation withdrawn", tone: "success" });
                setConfirmId(null);
              }}
            >
              {confirmRecording.consent === "authorised" ? "Withdraw" : "I have the right — authorise"}
            </Button>
          </div>
        )}
      </Modal>
    </>
  );
}

const ConsentBadge = ({ consent }: { consent: "authorised" | "pending" }) =>
  consent === "authorised" ? (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 px-2.5 py-1 text-[11px] text-gold">
      <CheckCircle2 className="size-3" /> Authorised
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-[11px] text-muted">
      <Clock className="size-3" /> Awaiting consent
    </span>
  );

export default clientPage(VoicePage);
