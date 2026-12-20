import { useEffect, useRef, useState } from "react";
import { createClient } from "../../lib/supabase/client";

type Connection = "connecting" | "live" | "delayed" | "offline";

function chime(context: AudioContext) {
  for (const [frequency, delay] of [
    [660, 0],
    [880, 0.13],
  ]) {
    const tone = context.createOscillator();
    const volume = context.createGain();
    const start = context.currentTime + delay;
    tone.frequency.value = frequency;
    volume.gain.setValueAtTime(0, start);
    volume.gain.linearRampToValueAtTime(0.07, start + 0.015);
    volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.32);
    tone.connect(volume).connect(context.destination);
    tone.start(start);
    tone.stop(start + 0.33);
  }
}

export function useReceptionFeed() {
  const [connection, setConnection] = useState<Connection>("connecting");
  const [version, reload] = useState(0);
  const [sound, setSound] = useState(false);
  const [soundError, setSoundError] = useState(false);
  const audio = useRef<AudioContext | null>(null);

  async function toggleSound() {
    setSoundError(false);
    if (audio.current) {
      void audio.current.close();
      audio.current = null;
      setSound(false);
      return;
    }
    try {
      const context = new AudioContext();
      audio.current = context;
      await context.resume();
      if (context !== audio.current) return;
      chime(context);
      setSound(true);
    } catch {
      void audio.current?.close();
      audio.current = null;
      setSoundError(true);
    }
  }

  function notify() {
    const context = audio.current;
    if (!context) return;
    if (context.state === "running") chime(context);
    else {
      void context.close();
      audio.current = null;
      setSound(false);
      setSoundError(true);
    }
  }

  useEffect(() => {
    const db = createClient();
    let active = true;
    let joined = false;
    let refreshTimer: number | undefined;
    const refresh = () => {
      if (!active || refreshTimer !== undefined) return;
      refreshTimer = window.setTimeout(() => {
        refreshTimer = undefined;
        reload((n) => n + 1);
      }, 150);
    };
    const reconnect = () => {
      setConnection(joined ? "live" : "delayed");
      void subscribe();
      refresh();
    };
    const offline = () => setConnection("offline");
    const visible = () => {
      if (document.visibilityState === "visible" && navigator.onLine) refresh();
    };

    // A broadcast is only a hint. Always read the authorized snapshot before alerting.
    let channel: ReturnType<typeof db.channel> | undefined;
    let joining = false;
    async function subscribe() {
      if (joining || channel || !navigator.onLine) return;
      joining = true;
      try {
        await db.realtime.setAuth();
        if (!active) return;
        const current = db.channel("staff:bookings", { config: { private: true } });
        channel = current;
        current.on("broadcast", { event: "bookings_changed" }, refresh).subscribe((status) => {
          if (!active || current !== channel) return;
          joined = status === "SUBSCRIBED";
          setConnection(!navigator.onLine ? "offline" : joined ? "live" : "delayed");
          if (joined) refresh();
          // The SDK retries transient errors itself. A closed channel needs a new subscription.
          if (status === "CLOSED") channel = undefined;
        });
      } catch {
        if (active) setConnection(navigator.onLine ? "delayed" : "offline");
      } finally {
        joining = false;
      }
    }
    void subscribe();
    if (!navigator.onLine) offline();
    window.addEventListener("online", reconnect);
    window.addEventListener("offline", offline);
    document.addEventListener("visibilitychange", visible);
    // Keep reception working while the private channel reconnects.
    const fallback = window.setInterval(() => {
      if (!joined && navigator.onLine) {
        refresh();
        void subscribe();
      }
    }, 15000);

    return () => {
      active = false;
      window.clearTimeout(refreshTimer);
      window.clearInterval(fallback);
      window.removeEventListener("online", reconnect);
      window.removeEventListener("offline", offline);
      document.removeEventListener("visibilitychange", visible);
      if (channel) void db.removeChannel(channel);
      void audio.current?.close();
      audio.current = null;
    };
  }, []);

  return { connection, version, reload, sound, toggleSound, soundError, notify };
}
