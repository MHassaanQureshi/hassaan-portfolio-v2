"use client";

import { useEffect, useRef, useState } from "react";
import { motionAllowed } from "@/lib/motion";

type EndingProgress = {
  progress: number;
  active: boolean;
  reversing?: boolean;
};

type FireworkBurst = { site: number };

function trackSource(
  source: AudioScheduledSourceNode,
  activeSources: Set<AudioScheduledSourceNode>,
) {
  activeSources.add(source);
  source.addEventListener("ended", () => activeSources.delete(source), { once: true });
}

function playNoise(
  context: AudioContext,
  activeSources: Set<AudioScheduledSourceNode>,
  startAt: number,
  duration: number,
  volume: number,
  cutoff: number,
) {
  const frameCount = Math.max(2, Math.floor(context.sampleRate * duration));
  const buffer = context.createBuffer(1, frameCount, context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let frame = 0; frame < frameCount; frame++) {
    const fade = 1 - frame / frameCount;
    samples[frame] = (Math.random() * 2 - 1) * fade * fade;
  }

  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  source.buffer = buffer;
  filter.type = "highpass";
  filter.frequency.setValueAtTime(cutoff, startAt);
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(context.destination);
  trackSource(source, activeSources);
  source.start(startAt);
  source.stop(startAt + duration + 0.01);
}

function playFirecracker(
  context: AudioContext,
  activeSources: Set<AudioScheduledSourceNode>,
  variation: number,
) {
  const startAt = context.currentTime;
  const pitch = 118 + (variation % 4) * 13;

  playNoise(context, activeSources, startAt, 0.035, 0.042, 1750);
  playNoise(context, activeSources, startAt + 0.025, 0.095, 0.025, 540);

  const pop = context.createOscillator();
  const popGain = context.createGain();
  pop.type = "triangle";
  pop.frequency.setValueAtTime(pitch, startAt + 0.012);
  pop.frequency.exponentialRampToValueAtTime(48, startAt + 0.16);
  popGain.gain.setValueAtTime(0.0001, startAt + 0.012);
  popGain.gain.exponentialRampToValueAtTime(0.022, startAt + 0.025);
  popGain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.17);
  pop.connect(popGain);
  popGain.connect(context.destination);
  trackSource(pop, activeSources);
  pop.start(startAt + 0.012);
  pop.stop(startAt + 0.18);

  for (let crackle = 0; crackle < 4; crackle++) {
    const delay = 0.12 + crackle * 0.055 + ((variation + crackle) % 3) * 0.012;
    playNoise(context, activeSources, startAt + delay, 0.018, 0.014, 1250);
  }
}

export default function ContactEnding() {
  const [soundOn, setSoundOn] = useState(false);
  const [soundUnavailable, setSoundUnavailable] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const enabledRef = useRef(false);
  const reversingRef = useRef(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const activeSourcesRef = useRef(new Set<AudioScheduledSourceNode>());

  useEffect(() => {
    const section = document.getElementById("contact");
    const card = section?.querySelector<HTMLElement>(".contact-card");
    if (!section || !card) return;
    const animateRise = motionAllowed();
    const phoneQuery = matchMedia("(max-width: 760px)");

    const stopAudio = () => {
      activeSourcesRef.current.forEach((source) => source.stop());
      activeSourcesRef.current.clear();
      const context = audioContextRef.current;
      if (context?.state === "running") {
        void context.suspend().catch(() => setSoundUnavailable(true));
      }
    };

    const failAudio = () => {
      enabledRef.current = false;
      setSoundOn(false);
      setSoundUnavailable(true);
      stopAudio();
    };

    const onEndingProgress = (event: Event) => {
      const { progress, active, reversing } = (event as CustomEvent<EndingProgress>).detail;
      // Phones get the form sooner instead of an extra screen of empty night sky.
      const [riseStart, riseLength] = phoneQuery.matches ? [0.42, 0.34] : [0.68, 0.32];
      const formProgress = animateRise
        ? Math.max(0, Math.min(1, (progress - riseStart) / riseLength))
        : active
          ? 1
          : 0;
      const rise = (1 - formProgress) * (window.innerHeight + card.offsetHeight);
      card.style.transform = `translateY(${rise}px)`;
      card.style.opacity = String(formProgress);
      card.style.visibility = active && formProgress > 0.001 ? "visible" : "hidden";
      card.style.pointerEvents = active && formProgress >= 0.98 ? "auto" : "none";
      if (buttonRef.current) {
        buttonRef.current.style.visibility = active ? "visible" : "hidden";
      }

      reversingRef.current = Boolean(reversing);
      if (reversing || !active) stopAudio();
    };

    const onFireworkBurst = (event: Event) => {
      const { site: siteIndex } = (event as CustomEvent<FireworkBurst>).detail;
      const context = audioContextRef.current;
      if (!enabledRef.current || reversingRef.current || !context) return;

      const play = () => {
        if (!enabledRef.current || reversingRef.current || context.state !== "running") return;
        try {
          playFirecracker(context, activeSourcesRef.current, siteIndex);
        } catch {
          failAudio();
        }
      };

      if (context.state === "running") {
        play();
      } else {
        void context.resume().then(play).catch(failAudio);
      }
    };

    window.addEventListener("hq:ending-progress", onEndingProgress);
    window.addEventListener("hq:firework-burst", onFireworkBurst);
    return () => {
      window.removeEventListener("hq:ending-progress", onEndingProgress);
      window.removeEventListener("hq:firework-burst", onFireworkBurst);
      card.style.removeProperty("transform");
      card.style.removeProperty("opacity");
      card.style.removeProperty("visibility");
      card.style.removeProperty("pointer-events");
      activeSourcesRef.current.forEach((source) => source.stop());
      activeSourcesRef.current.clear();
      const context = audioContextRef.current;
      if (context && context.state !== "closed") void context.close();
      audioContextRef.current = null;
    };
  }, []);

  const toggleSound = async () => {
    if (soundOn) {
      enabledRef.current = false;
      setSoundOn(false);
      activeSourcesRef.current.forEach((source) => source.stop());
      activeSourcesRef.current.clear();
      const context = audioContextRef.current;
      if (context?.state === "running") {
        await context.suspend().catch(() => setSoundUnavailable(true));
      }
      return;
    }

    if (!window.AudioContext) {
      setSoundUnavailable(true);
      return;
    }

    try {
      const context = audioContextRef.current ?? new window.AudioContext();
      audioContextRef.current = context;
      await context.resume();
      if (context.state !== "running") {
        setSoundUnavailable(true);
        return;
      }
      enabledRef.current = true;
      reversingRef.current = false;
      setSoundUnavailable(false);
      setSoundOn(true);
    } catch {
      setSoundUnavailable(true);
    }
  };

  return (
    <button
      ref={buttonRef}
      className="ending-sound-toggle"
      type="button"
      aria-pressed={soundOn}
      aria-label={
        soundUnavailable
          ? "Firecracker sounds unavailable"
          : soundOn
            ? "Mute firecracker sounds"
            : "Enable firecracker sounds"
      }
      title={
        soundUnavailable
          ? "Firecracker sounds unavailable"
          : soundOn
            ? "Mute sounds"
            : "Enable sounds"
      }
      onClick={() => void toggleSound()}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 10v4h4l5 4V6l-5 4H4Z" />
        {soundOn && (
          <>
            <path d="M16 9a4 4 0 0 1 0 6" />
            <path d="M18.5 6.5a8 8 0 0 1 0 11" />
          </>
        )}
      </svg>
    </button>
  );
}
