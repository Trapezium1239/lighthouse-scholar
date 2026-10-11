"use client";

import type { CSSProperties } from "react";
import { useGameEngine } from "./GameEngine";
import { getZoneConfig, checkZoneUnlocked } from "@/lib/typing-game/zone-config";
import type { ZoneId } from "@/lib/typing-game/types";
import { Icon, type IconName } from "@/components/ui/icon";

const ZONE_IDS: ZoneId[] = [1, 2, 3, 4, 5];

const ZONE_ICONS: Record<ZoneId, IconName> = {
  1: "computerMouse",
  2: "keyboard",
  3: "sliders",
  4: "hashtag",
  5: "gauge",
};

export function StartHub() {
  const { state, startZone } = useGameEngine();

  if (state.isPlaying) return null;

  if (!state.isInitialized || !state.studentRecord) {
    return (
      <div style={styles.boot}>
        <Icon name="rocket" size="2x" />
        <p style={styles.bootText}>INITIALIZING CARGO MANIFEST…</p>
        {!state.isInitialized && <p style={styles.bootHint}>Loading your training profile</p>}
      </div>
    );
  }

  const record = state.studentRecord;

  return (
    <div style={styles.backdrop}>
      <div style={styles.shell}>
        <div style={styles.header}>
          <div style={styles.titleRow}>
            <Icon name="rocket" className="mr-2" />
            <h1 style={styles.title}>THE CYBER-COURIER: PLANET KEY-PAD</h1>
          </div>
          <p style={styles.subtitle}>Choose a zone to begin your delivery run. Progress saves automatically on this device.</p>
        </div>

        <div style={styles.grid}>
          {ZONE_IDS.map((zone) => {
            const config = getZoneConfig(zone);
            const progress = record.zones.find((z) => z.zone === zone);
            const stars = progress?.stars ?? 0;
            const unlocked = checkZoneUnlocked(record, zone);
            const label = progress?.completed ? "Completed" : stars > 0 ? "In progress" : unlocked ? "Ready" : "Locked";

            return (
              <div key={zone} style={styles.card}>
                <div style={{ ...styles.accent, background: unlocked ? config.color : "#2a3444" }} />
                <div style={styles.cardBody}>
                  <div style={styles.cardTop}>
                    <div style={styles.zoneIcon} aria-hidden="true">
                      <Icon name={ZONE_ICONS[zone]} />
                    </div>
                    <span style={zoneBadgeStyles({ unlocked, label })}>
                      {!unlocked && <Icon name="lock" size="1x" className="mr-1" />}
                      {label.toUpperCase()}
                    </span>
                  </div>

                  <h2 style={styles.zoneName}>ZONE {zone} — {config.name.toUpperCase()}</h2>
                  <p style={styles.zoneDesc}>{config.description}</p>

                  <div style={styles.starsRow}>
                    <Icon name="star" className="mr-1" size="1x" />
                    <span style={styles.starsText} aria-label={`${stars} of 3 stars`}>
                      {"★".repeat(stars)}
                      <span style={{ color: "#3b4a5d" }}>{"★".repeat(3 - stars)}</span>
                    </span>
                    {stars > 0 && (
                      <span style={styles.bestText}>
                        Best {progress?.bestWpm ?? 0} WPM · {(progress?.bestAccuracy ?? 0) * 100}% acc
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => startZone(zone)}
                    disabled={!unlocked}
                    style={{
                      ...styles.startBtn,
                      opacity: unlocked ? 1 : 0.45,
                      background: unlocked ? config.color : "#1f2937",
                      color: unlocked ? "#0a0f1a" : "#9ca3af",
                    }}
                  >
                    {unlocked ? <><Icon name="play" className="mr-1" />Start Zone</> : "Beat previous zone to unlock"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <p style={styles.footerNote}>
          <Icon name="lightbulb" className="mr-1" />
          Tip: start with Zone 1 to practice mouse control, then progress to typing zones as they unlock.
        </p>
      </div>
    </div>
  );
}

function zoneBadgeStyles({ unlocked, label }: { unlocked: boolean; label: string }): CSSProperties {
  return {
    display: "inline-flex",
    alignItems: "center",
    minWidth: label.length > 6 ? 84 : 64,
    justifyContent: "center",
    padding: "4px 8px",
    borderRadius: 999,
    fontSize: "0.68rem",
    fontWeight: 800,
    letterSpacing: "0.08em",
    color: unlocked ? "#0b192c" : "#9ca3af",
    background: unlocked ? "#C9A227" : "#1f2937",
  };
}

const styles: Record<string, CSSProperties> = {
  backdrop: {
    position: "absolute",
    inset: 0,
    overflowY: "auto",
    background: "#000",
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "center",
    padding: "40px 20px 48px",
  },
  shell: {
    width: "100%",
    maxWidth: 980,
    fontFamily: "system-ui, sans-serif",
  },
  header: {
    textAlign: "center",
    marginBottom: 32,
  },
  titleRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "#C9A227",
  },
  title: {
    fontSize: "1.5rem",
    fontWeight: 800,
    letterSpacing: "0.1em",
    color: "#fff",
    margin: 0,
  },
  subtitle: {
    color: "#9aa7bd",
    fontSize: "0.95rem",
    margin: "10px 0 0",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
    gap: 16,
  },
  card: {
    position: "relative",
    background: "#0e1626",
    border: "1px solid #24314a",
    borderRadius: 14,
    overflow: "hidden",
  },
  accent: {
    height: 4,
    width: "100%",
  },
  cardBody: {
    padding: 16,
  },
  cardTop: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  zoneIcon: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: 40,
    height: 40,
    borderRadius: 10,
    background: "#16233a",
    color: "#dbe6f5",
  },
  zoneName: {
    fontSize: "0.95rem",
    fontWeight: 800,
    letterSpacing: "0.06em",
    color: "#fff",
    margin: 0,
  },
  zoneDesc: {
    fontSize: "0.85rem",
    lineHeight: 1.5,
    color: "#9aa7bd",
    margin: "8px 0 14px",
  },
  starsRow: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    color: "#C9A227",
    marginBottom: 14,
    fontSize: "0.95rem",
  },
  starsText: {
    letterSpacing: 2,
  },
  bestText: {
    color: "#7d8ba0",
    fontSize: "0.78rem",
  },
  startBtn: {
    width: "100%",
    padding: "11px 14px",
    borderRadius: 10,
    border: "none",
    fontWeight: 800,
    letterSpacing: "0.05em",
    fontSize: "0.85rem",
    cursor: "pointer",
  },
  boot: {
    position: "absolute",
    inset: 0,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    color: "#C9A227",
    background: "#000",
    fontFamily: "system-ui, sans-serif",
  },
  bootText: {
    margin: 0,
    fontSize: "1rem",
    fontWeight: 700,
    letterSpacing: "0.12em",
    color: "#fff",
  },
  bootHint: {
    margin: 0,
    fontSize: "0.78rem",
    color: "#7d8ba0",
  },
  footerNote: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "#7d8ba0",
    fontSize: "0.82rem",
    marginTop: 28,
  },
};