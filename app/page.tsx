"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  autoSpendEvolution,
  connectAndPrepareSubAccount,
  getCachedSession,
  type EvolvatarSession,
} from "@/lib/baseAccount"; // Base Account SDK helpers (see lib/baseAccount.ts)

const STORAGE_KEY = "evolvatar_state";
const AUTO_SPEND_AMOUNT = 0.0001;
const EVOLUTION_INTERVAL_MS = 60_000;

interface EvolvatarState {
  stage: number;
  color: string;
  emoji: string;
}

const EMOJIS = ["🧬", "✨", "🌈", "🦾", "🛰️", "🧪", "🛸", "🌌", "🪐", "🧠"];

function randomColor() {
  const hue = Math.floor(Math.random() * 360);
  return `hsl(${hue} 80% 50%)`;
}

function randomEmoji() {
  return EMOJIS[Math.floor(Math.random() * EMOJIS.length)];
}

function loadState(): EvolvatarState {
  if (typeof window === "undefined") {
    return { stage: 0, color: randomColor(), emoji: randomEmoji() };
  }
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return { stage: 0, color: randomColor(), emoji: randomEmoji() };
  }
  try {
    const parsed = JSON.parse(raw) as EvolvatarState;
    return {
      stage: parsed.stage ?? 0,
      color: parsed.color ?? randomColor(),
      emoji: parsed.emoji ?? randomEmoji(),
    };
  } catch (error) {
    console.warn("Failed to parse stored Evolvatar state", error);
    return { stage: 0, color: randomColor(), emoji: randomEmoji() };
  }
}

export default function HomePage() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [state, setState] = useState<EvolvatarState>(() => loadState());
  const stateRef = useRef<EvolvatarState>(state);
  const [session, setSession] = useState<EvolvatarSession | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [lastEvolutionAt, setLastEvolutionAt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const formattedBalance = useMemo(() => {
    if (!session) return "--";
    return `${session.balance.toFixed(6)} ETH`;
  }, [session]);

  const drawAvatar = useCallback(
    (nextState: EvolvatarState) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const { width, height } = canvas;
      ctx.clearRect(0, 0, width, height);

      // Background circle
      ctx.fillStyle = "#0b1020";
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = nextState.color;
      ctx.beginPath();
      ctx.arc(width / 2, height / 2, width * 0.35, 0, 2 * Math.PI);
      ctx.fill();

      ctx.font = `${width * 0.3}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#ffffff";
      ctx.fillText(nextState.emoji, width / 2, height / 2 + width * 0.02);

      ctx.font = `${width * 0.12}px monospace`;
      ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
      ctx.fillText(`Lv.${nextState.stage}`, width / 2, height * 0.85);
    },
    []
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    drawAvatar(state);
  }, [state, drawAvatar]);

  useEffect(() => {
    const cached = getCachedSession();
    if (cached) {
      setSession(cached);
    }
  }, []);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const evolve = useCallback(async () => {
    const currentState = stateRef.current;
    setStatus("Evolving avatar");
    setError(null);
    try {
      const updatedSession = await autoSpendEvolution();
      if (!updatedSession) {
        setStatus("Reconnecting required");
        return;
      }

      const nextState: EvolvatarState = {
        stage: currentState.stage + 1,
        color: randomColor(),
        emoji: randomEmoji(),
      };
      setSession(updatedSession);
      setState(nextState);
      setLastEvolutionAt(Date.now());
      setStatus(`Evolution ${nextState.stage} complete`);
    } catch (sdkError) {
      console.error("Evolution failed", sdkError);
      setError("Evolution failed. Please reconnect.");
      setStatus(null);
    }
  }, []);

  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    if (!session) {
      if (intervalRef.current) {
        window.clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    drawAvatar(stateRef.current);
    evolve();
    intervalRef.current = window.setInterval(() => {
      evolve();
    }, EVOLUTION_INTERVAL_MS);

    return () => {
      if (intervalRef.current) {
        window.clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [session, drawAvatar, evolve]);

  const handleConnect = useCallback(async () => {
    setIsConnecting(true);
    setStatus("Requesting wallet access");
    setError(null);
    try {
      const prepared = await connectAndPrepareSubAccount(0.01);
      setSession(prepared);
      setStatus("Auto-spend approved");
    } catch (sdkError) {
      console.error("Connection failed", sdkError);
      setError("Connection failed. Please retry.");
      setStatus(null);
    } finally {
      setIsConnecting(false);
    }
  }, []);

  const nextEvolutionCountdown = useMemo(() => {
    if (!lastEvolutionAt) return "--";
    const elapsed = Date.now() - lastEvolutionAt;
    const remaining = Math.max(EVOLUTION_INTERVAL_MS - elapsed, 0);
    return `${Math.ceil(remaining / 1000)}s`;
  }, [lastEvolutionAt, state.stage]);

  return (
    <main
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "1.5rem",
        padding: "2rem",
        width: "100%",
        maxWidth: "640px",
        boxSizing: "border-box",
        background: "rgba(11, 16, 32, 0.8)",
        border: "1px solid rgba(255, 255, 255, 0.08)",
        borderRadius: "24px",
        boxShadow: "0 20px 80px rgba(0, 0, 0, 0.3)",
      }}
    >
      <header style={{ textAlign: "center" }}>
        <h1 style={{ margin: 0, fontSize: "2.25rem" }}>Evolvatar</h1>
        <p style={{ marginTop: "0.5rem", opacity: 0.75 }}>
          Self-evolving NFT avatar powered by Base sub-accounts with auto-spend.
        </p>
      </header>

      <canvas
        ref={canvasRef}
        width={320}
        height={320}
        style={{
          width: "320px",
          height: "320px",
          borderRadius: "32px",
          border: "1px solid rgba(255,255,255,0.1)",
          background: "#0b1020",
        }}
      />

      <section
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "0.5rem",
          alignItems: "center",
          width: "100%",
        }}
      >
        <button
          onClick={handleConnect}
          disabled={isConnecting || !!session}
          style={{
            padding: "0.9rem 1.6rem",
            borderRadius: "999px",
            border: "none",
            cursor: isConnecting || session ? "not-allowed" : "pointer",
            fontWeight: 600,
            background: session ? "rgba(92, 219, 149, 0.3)" : "linear-gradient(120deg, #24a0ff, #8b5dff)",
            color: "white",
            width: "fit-content",
            transition: "all 0.2s ease",
            opacity: isConnecting ? 0.7 : 1,
          }}
        >
          {session ? "Evolution Approved" : isConnecting ? "Connecting..." : "Connect Wallet + Approve Evolution"}
        </button>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
            gap: "1rem",
            width: "100%",
          }}
        >
          <StatCard label="Evolution Stage" value={`Lv. ${state.stage}`} />
          <StatCard label="Sub-account balance" value={formattedBalance} />
          <StatCard label="Next evolution" value={nextEvolutionCountdown} />
        </div>

        <p style={{ margin: 0, fontSize: "0.9rem", opacity: 0.75, textAlign: "center" }}>
          Evolutions auto-spend {AUTO_SPEND_AMOUNT} ETH from the Base sub-account every minute — no more wallet pop-ups.
        </p>
        {status && (
          <p style={{ margin: 0, fontSize: "0.85rem", color: "#5cdb95" }}>{status}</p>
        )}
        {error && (
          <p style={{ margin: 0, fontSize: "0.85rem", color: "#ff6b6b" }}>{error}</p>
        )}
      </section>
    </main>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div
      style={{
        padding: "1rem",
        borderRadius: "16px",
        background: "rgba(255,255,255,0.06)",
        border: "1px solid rgba(255,255,255,0.08)",
        textAlign: "center",
      }}
    >
      <p style={{ margin: 0, fontSize: "0.75rem", opacity: 0.6, textTransform: "uppercase" }}>{label}</p>
      <p style={{ margin: "0.4rem 0 0", fontSize: "1.1rem", fontWeight: 600 }}>{value}</p>
    </div>
  );
}
