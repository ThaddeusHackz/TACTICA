"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { describe, mediaClock, PILOT_WINDOWS, type WindowKey } from "@/lib/landing/moments";
import { openAsk, setAskContext } from "@/lib/ask-context";
import { PitchSvg } from "./PitchSvg";
import type { Scene, SceneState } from "./scene";

const MOTION_KEY = "tactica.motion";

export function MatchStage({ selected, onSelect }: { selected: WindowKey; onSelect: (k: WindowKey) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<Scene | null>(null);
  const state = useRef<SceneState>({ key: "A", reveal: 0, cam: 0, focus: 0, tilt: 0 });
  const clock = useRef({ raf: 0, t: 0, last: 0, key: "A" as WindowKey });
  const [reduced, setReduced] = useState(false);
  const [flat, setFlat] = useState(false);
  const [unavailable, setUnavailable] = useState("");
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [steps, setSteps] = useState(PILOT_WINDOWS.A.events.length);
  const w = PILOT_WINDOWS[selected];

  const draw = useCallback(() => {
    scene.current?.render(state.current);
    setSteps(Math.ceil(state.current.reveal - 0.001));
  }, []);

  const stop = useCallback(() => {
    cancelAnimationFrame(clock.current.raf);
    clock.current.raf = 0;
    setPlaying(false);
  }, []);

  /** Jump to the finished, readable tactical view of one window. */
  const settle = useCallback((key: WindowKey) => {
    stop();
    state.current = { ...state.current, key, cam: 1, focus: key === "B" ? 1 : 0, reveal: PILOT_WINDOWS[key].events.length };
    draw();
  }, [draw, stop]);

  /** A: arrival, crane, trace. B: a short explicit cut, then trace. Both stop and hold. */
  const play = useCallback((key: WindowKey, resume = false) => {
    cancelAnimationFrame(clock.current.raf);
    const c = clock.current;
    if (!resume) c.t = 0;
    c.key = key;
    c.last = performance.now();
    const count = PILOT_WINDOWS[key].events.length;
    const fromFocus = state.current.focus;
    const traceStart = key === "A" ? 2 : 0.55;
    const traceLength = key === "A" ? 3.5 : 2;
    const frame = (now: number) => {
      c.t += Math.min(0.05, (now - c.last) / 1000);
      c.last = now;
      const s = state.current;
      s.key = key;
      if (key === "A") {
        s.cam = Math.max(0, Math.min(1, (c.t - 0.9) / 1.1));
        s.focus = fromFocus * Math.max(0, 1 - c.t / 0.55);
      } else {
        s.cam = 1;
        s.focus = Math.max(fromFocus, Math.min(1, c.t / 0.55));
      }
      s.reveal = Math.max(0, Math.min(1, (c.t - traceStart) / traceLength)) * count;
      draw();
      if (c.t < traceStart + traceLength) c.raf = requestAnimationFrame(frame);
      else { c.raf = 0; setPlaying(false); }
    };
    setPlaying(true);
    c.raf = requestAnimationFrame(frame);
  }, [draw]);

  useEffect(() => {
    let cancelled = false;
    const stored = localStorage.getItem(MOTION_KEY);
    const wantsReduced = stored ? stored === "reduced" : window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setReduced(wantsReduced);
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saveData) {
      setUnavailable("Data saver is on, so this is the 2D view.");
      state.current.reveal = PILOT_WINDOWS.A.events.length;
      return;
    }
    let observer: ResizeObserver | undefined;
    (async () => {
      try {
        const THREE = await import("three");
        const { createScene } = await import("./scene");
        if (cancelled || !host.current) return;
        scene.current = createScene(THREE, host.current, () => {
          stop();
          setUnavailable("The 3D view was lost, so this is the 2D view. Your selection is kept.");
        });
        observer = new ResizeObserver(() => scene.current?.resize());
        observer.observe(host.current);
        setReady(true);
        if (wantsReduced) settle("A");
        else play("A");
      } catch {
        setUnavailable("3D is not available on this device, so this is the 2D view.");
        state.current.reveal = PILOT_WINDOWS.A.events.length;
      }
    })();
    return () => {
      cancelled = true;
      cancelAnimationFrame(clock.current.raf);
      observer?.disconnect();
      scene.current?.dispose();
      scene.current = null;
    };
  }, [play, settle, stop]);

  // Stop drawing when hidden; tip towards plan view as the reader scrolls past.
  useEffect(() => {
    const onHide = () => { if (document.hidden) stop(); };
    const onScroll = () => {
      if (reduced || clock.current.raf || !scene.current || !host.current) return;
      const box = host.current.getBoundingClientRect();
      const tilt = Math.max(0, Math.min(1, -box.top / (box.height * 0.8)));
      if (box.bottom < 0 || Math.abs(tilt - state.current.tilt) < 0.01) return;
      state.current.tilt = tilt;
      scene.current.render(state.current);
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("scroll", onScroll);
    };
  }, [reduced, stop]);

  useEffect(() => {
    const final = PILOT_WINDOWS[selected].events.at(-1)!;
    setAskContext({ match: "Pilot: Metrica Sample Game 2", period: final.period, clock: mediaClock(final.videoMs), room: "Film Room", eventId: final.id });
    return () => setAskContext(null);
  }, [selected]);

  function choose(key: WindowKey) {
    onSelect(key);
    if (reduced || !scene.current || flat) settle(key);
    else play(key);
  }
  function scrub(n: number) {
    stop();
    state.current = { ...state.current, key: selected, cam: 1, focus: selected === "B" ? 1 : 0, reveal: n };
    draw();
  }
  function toggleMotion() {
    const next = !reduced;
    setReduced(next);
    localStorage.setItem(MOTION_KEY, next ? "reduced" : "full");
    if (next) settle(selected);
  }

  const show2d = flat || !!unavailable || !ready;
  const end = w.events.at(-1)!;

  return (
    <div className="tl-stage-wrap">
      <div className="tl-stage" onPointerDown={() => playing && settle(selected)}>
        <div ref={host} className="tl-canvas" style={{ visibility: show2d ? "hidden" : "visible" }} />
        {show2d && <PitchSvg window={w} steps={ready || unavailable ? steps : undefined} className="tl-flat" />}
        <p className="tl-slate">
          <strong>{selected}</strong> {w.title} · period {end.period} · pilot clock {mediaClock(w.startMs)} to {mediaClock(w.endMs)}
        </p>
        {!playing && (
          <p className="tl-tag" key={selected}>
            <span aria-hidden="true">◆</span> {mediaClock(end.videoMs)} {describe(end)} <code>{end.id}</code>
          </p>
        )}
      </div>
      {unavailable && <p className="tl-note" role="status">{unavailable}</p>}
      <div className="tl-controls">
        <div role="group" aria-label="Choose a moment">
          {(["A", "B"] as const).map((k) => (
            <button key={k} type="button" aria-pressed={selected === k} onClick={() => choose(k)}>
              {k === "A" ? "A · 35:22 counter" : "B · 49:19 recovery"}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Motion controls">
          {!flat && !unavailable && !reduced && (
            <>
              {playing ? (
                <>
                  <button type="button" onClick={stop}>Pause</button>
                  <button type="button" onClick={() => settle(selected)}>Skip intro</button>
                </>
              ) : (
                <>
                  {clock.current.t > 0 && steps < w.events.length && (
                    <button type="button" onClick={() => play(selected, true)}>Resume</button>
                  )}
                  <button type="button" onClick={() => play(selected)}>Replay</button>
                </>
              )}
            </>
          )}
          <button type="button" aria-pressed={reduced} onClick={toggleMotion}>Motion: {reduced ? "reduced" : "full"}</button>
          {!unavailable && (
            <button type="button" aria-pressed={flat} onClick={() => { settle(selected); setFlat(!flat); }}>
              {flat ? "Show 3D" : "Show 2D"}
            </button>
          )}
        </div>
      </div>
      <label className="tl-scrub">
        <span>Step through the recorded events: {steps} of {w.events.length}</span>
        <input type="range" min={0} max={w.events.length} value={Math.min(steps, w.events.length)} onChange={(e) => scrub(Number(e.target.value))} />
      </label>
      <p className="tl-note">
        A condensed reconstruction from the event record, not footage or live play. Line speed and height are drawing choices.
        No player positions are shown because none are tracked here.
      </p>
      <div className="tl-actions">
        <Link href="/demo">Open evidence</Link>
        <button type="button" onClick={() => openAsk(`Who covered the first presser in window ${selected}? Say what the event record cannot show.`)}>
          Ask who covered the first presser
        </button>
      </div>
    </div>
  );
}
