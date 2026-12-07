/** How a hobby tends to fit into a time budget. */
export type SessionStyle = "snack" | "standard" | "deep";

export type SessionEstimate = {
  minutes: number;
  style: SessionStyle;
  /** Short human hint for lookup chips / Pick reasons. */
  label: string;
};

export function sessionStyleFromMinutes(minutes: number): SessionStyle {
  if (minutes <= 25) return "snack";
  if (minutes <= 65) return "standard";
  return "deep";
}

export function sessionStyleLabel(style: SessionStyle): string {
  if (style === "snack") return "Short sessions";
  if (style === "deep") return "Longer sessions";
  return "Flexible sessions";
}

export function formatSessionHint(minutes: number, kind?: string): string {
  const style = sessionStyleFromMinutes(minutes);
  if (kind === "episode") return `≈${minutes} min episode`;
  if (kind === "runtime") return `≈${minutes} min runtime`;
  return `${sessionStyleLabel(style)} · ~${minutes}m`;
}

/** Infer a typical play session from genres / copy when no runtime API exists. */
export function estimateGameSession(input: {
  title?: string;
  description?: string;
  genres?: string[];
}): SessionEstimate {
  const blob = [input.title, input.description, ...(input.genres ?? [])]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  // Explicit long-form / boss-fight heavy
  if (
    /\b(souls(?:like)?|soulslike|elden ring|fromsoftware|jrpg|crpg|mmorpg|grand strategy|4x|open[\s-]?world|immersive sim)\b/.test(
      blob,
    ) ||
    /\b(role-?playing|rpg)\b/.test(blob)
  ) {
    return make(90, "deep", "Longer sessions");
  }

  // Snackable / drop-in
  if (
    /\b(platform(?:er| game)?|puzzle|kart|racing|fighting|arcade|rogue(?:like|lite)?|rhythm|shoot.?em.?up|bullet hell|idle|incremental|party game|party video game)\b/.test(
      blob,
    )
  ) {
    return make(20, "snack", "Short sessions");
  }

  // Cozy / flexible — easy to play a little or a lot
  if (
    /\b(farm(?:ing)?|life sim(?:ulation)?|cozy|city[- ]?builder|management sim|visual novel|metroidvania|roguelite)\b/.test(
      blob,
    )
  ) {
    return make(30, "snack", "Easy to dip into");
  }

  if (
    /\b(survival|sandbox|shooter|fps|sports|action-adventure|action adventure|adventure game)\b/.test(
      blob,
    )
  ) {
    return make(45, "standard", "Flexible sessions");
  }

  if (/\b(strategy|tactical|simulation video game|sim(?:ulation)?)\b/.test(blob)) {
    return make(60, "standard", "Flexible sessions");
  }

  return make(50, "standard", "Flexible sessions");
}

export function estimateTvSession(input: {
  description?: string;
  durationMinutes?: number;
}): SessionEstimate {
  if (input.durationMinutes && input.durationMinutes > 0) {
    const m = Math.round(input.durationMinutes);
    return {
      minutes: m,
      style: sessionStyleFromMinutes(m),
      label: formatSessionHint(m, "episode"),
    };
  }
  const desc = (input.description || "").toLowerCase();
  // Mini-series / limited often longer; kids shows shorter — keep simple defaults.
  if (/\b(miniseries|limited series|anthology)\b/.test(desc)) {
    return make(55, "standard", "≈55 min episode");
  }
  return make(42, "standard", "≈42 min episode");
}

export function estimateMovieSession(durationMinutes?: number): SessionEstimate {
  const m =
    durationMinutes && durationMinutes > 0
      ? Math.round(durationMinutes)
      : 120;
  return {
    minutes: m,
    style: sessionStyleFromMinutes(m),
    label: formatSessionHint(m, "runtime"),
  };
}

export function estimateAnimeSession(durationMinutes?: number): SessionEstimate {
  const m =
    durationMinutes && durationMinutes > 1
      ? Math.round(durationMinutes)
      : 24;
  return {
    minutes: m,
    style: sessionStyleFromMinutes(m),
    label: formatSessionHint(m, "episode"),
  };
}

export function estimateGunplaSession(): SessionEstimate {
  return make(45, "standard", "Flexible sessions");
}

function make(
  minutes: number,
  style: SessionStyle,
  label: string,
): SessionEstimate {
  return { minutes, style, label };
}
