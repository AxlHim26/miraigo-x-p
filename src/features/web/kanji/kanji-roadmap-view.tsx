"use client";

import { useTheme } from "@mui/material/styles";
import * as React from "react";

import {
  defaultKanjiRoadmapLevelId,
  type KanjiRoadmapLevel,
  kanjiRoadmapLevels,
} from "@/features/web/kanji/kanji-roadmap";
import { buildConnectorPath, buildOrbitArcPath, buildRoadmapNodes, getOrbitOffset } from "@/features/web/kanji/kanji-roadmap-geometry";
import { darkTones, type LevelTone, lightTones, withAlpha } from "@/features/web/kanji/kanji-tones";
import { useRouter } from "@/features/web/components/web-router";
import { cn } from "@/features/web/styles/cn";

type DayState = "complete" | "current" | "upcoming";
type KanjiRoadmapViewProps = {
  levels?: [KanjiRoadmapLevel, ...KanjiRoadmapLevel[]];
  initialLevelId?: string;
};


const getDayState = (day: number, currentDay: number): DayState => {
  if (day < currentDay) return "complete";
  if (day === currentDay) return "current";
  return "upcoming";
};

const getNodeStyle = (state: DayState, tone: LevelTone, isHovered: boolean, isDark: boolean): React.CSSProperties => {
  // Hover always lights the node up in the level tone, whatever its state.
  if (isHovered || state === "complete") {
    return {
      background: `linear-gradient(140deg, ${tone.solid}, ${withAlpha(tone.solid, 0.82)})`,
      borderColor: "transparent",
      color: "#ffffff",
      boxShadow: isHovered
        ? `0 26px 48px -14px ${withAlpha(tone.solid, 0.62)}, 0 0 0 6px ${withAlpha(tone.solid, 0.12)}`
        : `0 16px 30px -18px ${withAlpha(tone.solid, 0.75)}`,
    };
  }

  if (state === "current") {
    return {
      background: isDark ? tone.soft : `linear-gradient(140deg, #ffffff, ${tone.soft})`,
      borderColor: tone.solid,
      color: isDark ? "#f2f2f2" : "#1f2430",
      boxShadow: `0 18px 36px -20px ${withAlpha(tone.solid, 0.6)}`,
    };
  }

  return {
    background: isDark ? "#303030" : "#ffffff",
    borderColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.06)",
    color: isDark ? "#e5e5e5" : "#1f2430",
    boxShadow: isDark ? "0 14px 30px -20px rgba(0,0,0,0.9)" : "0 14px 30px -20px rgba(15,23,42,0.35)",
  };
};

const GRID_COLUMNS = [6, 19, 32, 45, 58, 71, 84, 97];

export default function KanjiRoadmapView({ levels = kanjiRoadmapLevels, initialLevelId }: KanjiRoadmapViewProps) {
  const router = useRouter();
  const [activeLevelId, setActiveLevelId] = React.useState(
    initialLevelId && levels.some((level) => level.id === initialLevelId) ? initialLevelId : defaultKanjiRoadmapLevelId,
  );
  const [hoveredDayId, setHoveredDayId] = React.useState<string | null>(null);
  const isDark = useTheme().palette.mode === "dark";
  const tones = isDark ? darkTones : lightTones;
  const toneOf = (level: KanjiRoadmapLevel): LevelTone => tones[level.level] ?? lightTones.N5!;
  const viewportRef = React.useRef<HTMLDivElement | null>(null);

  const activeLevel = levels.find((level) => level.id === activeLevelId) ?? levels[0];
  const activeTone = toneOf(activeLevel);

  const { canvasHeight, nodes } = React.useMemo(() => buildRoadmapNodes(activeLevel), [activeLevel]);

  const connectorSegments = React.useMemo(
    () =>
      nodes.flatMap((node, index) => {
        const previousNode = index > 0 ? nodes[index - 1] : undefined;
        return previousNode ? [{ previousNode, node, index: index - 1 }] : [];
      }),
    [nodes],
  );

  React.useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const frame = requestAnimationFrame(() => {
      viewport.scrollTo({ top: viewport.scrollHeight, behavior: "auto" });
    });
    return () => cancelAnimationFrame(frame);
  }, [activeLevelId, canvasHeight]);

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(340px,452px)_minmax(0,1fr)]">
      <section
        aria-label="Chọn cấp độ"
        className="rounded-[32px] border border-black/[0.05] bg-white/70 p-4 shadow-[0_24px_60px_-44px_rgba(15,23,42,0.45)] dark:border-white/[0.07] dark:bg-[#262626] sm:p-5"
      >
        <div className="space-y-3">
          {levels.map((level) => {
            const isActive = level.id === activeLevel.id;
            const tone = toneOf(level);
            const learned = Math.round((level.kanjiCount * level.progress) / 100);

            return (
              <button
                key={level.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => {
                  setActiveLevelId(level.id);
                  setHoveredDayId(null);
                }}
                className={cn(
                  "flex w-full items-center gap-5 rounded-[26px] border p-4 text-left transition duration-300 focus-visible:outline-none focus-visible:ring-2 sm:p-5",
                  !isActive && "hover:-translate-y-0.5",
                )}
                style={{
                  borderColor: isActive ? withAlpha(tone.solid, 0.28) : isDark ? "rgba(255,255,255,0.07)" : "rgba(15,23,42,0.06)",
                  background: isActive
                    ? isDark
                      ? withAlpha(tone.solid, 0.14)
                      : `linear-gradient(135deg, ${withAlpha(tone.soft, 0.9)}, ${tone.soft})`
                    : isDark
                      ? "#2b2b2b"
                      : "#ffffff",
                  boxShadow: isActive
                    ? `0 22px 44px -32px ${withAlpha(tone.solid, 0.7)}`
                    : isDark
                      ? "0 14px 30px -26px rgba(0,0,0,0.8)"
                      : "0 14px 30px -26px rgba(15,23,42,0.4)",
                }}
              >
                <span
                  className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[18px] text-[26px] font-bold"
                  style={{
                    color: tone.deep,
                    backgroundColor: isActive ? withAlpha(tone.solid, 0.12) : isDark ? "#333333" : "#F4EFEC",
                  }}
                >
                  {level.level}
                </span>

                <span className="min-w-0 flex-1 space-y-3">
                  <span className="block text-[17px] text-slate-800 tabular-nums dark:text-neutral-200">
                    {learned} / {level.kanjiCount} chữ
                  </span>
                  <span className="block h-2.5 overflow-hidden rounded-full bg-slate-200/80 dark:bg-white/10">
                    <span
                      className="block h-full rounded-full"
                      style={{
                        width: `${Math.max(level.progress, level.progress > 0 ? 4 : 0)}%`,
                        background: `linear-gradient(90deg, ${tone.deep}, ${tone.solid})`,
                      }}
                    />
                  </span>
                </span>

                <span
                  className="flex w-[84px] shrink-0 flex-col items-center rounded-[18px] px-2 py-2.5"
                  style={{ backgroundColor: isActive ? withAlpha(tone.solid, 0.1) : isDark ? "#333333" : "#F3F3F4" }}
                >
                  <span
                    className="text-[26px] font-bold leading-none tabular-nums"
                    style={{ color: isActive ? tone.deep : isDark ? "#f2f2f2" : "#1f2430" }}
                  >
                    {level.progress}%
                  </span>
                  <span className="mt-1.5 text-xs font-medium uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400">
                    Done
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section
        aria-label={`Lộ trình Hán tự ${activeLevel.level}`}
        className="overflow-hidden rounded-[32px] border border-black/[0.05] bg-white/60 shadow-[0_24px_60px_-44px_rgba(15,23,42,0.45)] dark:border-white/[0.07] dark:bg-[#242424]"
      >
        <div
          ref={viewportRef}
          className="relative h-[620px] overflow-y-auto px-4 py-6 sm:h-[680px] sm:px-8 lg:h-[700px] [&::-webkit-scrollbar]:hidden"
          style={{ scrollbarWidth: "none" }}
          onMouseLeave={() => setHoveredDayId(null)}
        >
          <div className="relative" style={{ height: canvasHeight }}>
            <div className="pointer-events-none absolute inset-[22px]" aria-hidden="true">
              {GRID_COLUMNS.map((left) => (
                <span
                  key={left}
                  className="absolute inset-y-0 border-l border-dashed border-slate-200/80 dark:border-white/[0.06]"
                  style={{ left: `${left}%` }}
                />
              ))}
            </div>

            <div className="absolute inset-[22px]">
              <svg
                className="pointer-events-none absolute inset-0 h-full w-full"
                viewBox={`0 0 100 ${canvasHeight - 44}`}
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                {connectorSegments.map(({ previousNode, node, index }) => (
                  <path
                    key={`${previousNode.id}-${node.id}`}
                    d={buildConnectorPath(previousNode, node, index)}
                    fill="none"
                    stroke={isDark ? "rgba(161,161,170,0.45)" : "rgba(100,116,139,0.55)"}
                    strokeWidth={1.2}
                    strokeDasharray="7 7"
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                  />
                ))}
              </svg>

              {nodes.map((node) => {
                const state = getDayState(node.day, activeLevel.currentDay);
                const isHovered = hoveredDayId === node.id;
                const isDimmed = hoveredDayId !== null && !isHovered;

                return (
                  <div
                    key={node.id}
                    className={cn(
                      "absolute transition-opacity duration-300",
                      isHovered ? "z-30" : "z-10",
                      isDimmed && "opacity-25",
                    )}
                    style={{ left: `${node.x}%`, top: `${node.y}px`, transform: "translate(-50%, -50%)" }}
                  >
                    <div
                      className={cn(
                        "pointer-events-none absolute left-1/2 top-1/2 hidden h-[260px] w-[280px] -translate-x-1/2 -translate-y-1/2 transition-opacity duration-300 sm:block",
                        isHovered ? "opacity-100" : "opacity-0",
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className="absolute left-1/2 top-1/2 h-[272px] w-[272px] -translate-x-1/2 -translate-y-1/2 rounded-full backdrop-blur-[3px]"
                        style={{
                          background: isDark
                            ? "radial-gradient(circle, rgba(36,36,36,0.96) 62%, rgba(36,36,36,0) 72%)"
                            : `radial-gradient(circle, rgba(255,255,255,0.97) 55%, ${withAlpha(activeTone.soft, 0.9)} 66%, rgba(255,255,255,0) 72%)`,
                        }}
                      />
                      <span
                        className={cn(
                          "absolute left-1/2 top-[-58px] z-10 -translate-x-1/2 whitespace-nowrap rounded-full px-5 py-2 text-base font-bold transition duration-300",
                          isHovered ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0",
                        )}
                        style={{
                          color: activeTone.deep,
                          backgroundColor: activeTone.soft,
                          boxShadow: `0 10px 24px -14px ${withAlpha(activeTone.solid, 0.6)}`,
                        }}
                      >
                        {node.focus}
                      </span>

                      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 280 260" aria-hidden="true">
                        <path
                          d={buildOrbitArcPath(node.orbitPlacement)}
                          fill="none"
                          stroke={withAlpha(activeTone.solid, 0.55)}
                          strokeWidth={2.5}
                          strokeDasharray="9 9"
                          strokeLinecap="round"
                        />
                      </svg>

                      {node.kanji.map((kanji, index) => {
                        const orbit = getOrbitOffset(index, node.kanji.length, node.orbitPlacement);

                        return (
                          <div
                            key={`${node.id}-${kanji}-${index}`}
                            className={cn(
                              "absolute flex h-11 w-11 items-center justify-center rounded-full text-lg font-medium text-slate-900 transition duration-300 dark:text-neutral-100 sm:h-12 sm:w-12 sm:text-xl",
                              isHovered ? "scale-100 opacity-100" : "scale-50 opacity-0",
                            )}
                            style={{
                              left: "50%",
                              top: "50%",
                              transform: `translate(calc(-50% + ${orbit.x}px), calc(-50% + ${orbit.y}px))`,
                              transitionDelay: isHovered ? `${index * 22}ms` : "0ms",
                              backgroundColor: isDark ? "#333333" : "#ffffff",
                              boxShadow: isDark
                                ? "0 12px 24px -12px rgba(0,0,0,0.9)"
                                : `0 12px 26px -12px ${withAlpha(activeTone.solid, 0.45)}, 0 0 0 1px rgba(15,23,42,0.04)`,
                            }}
                          >
                            {kanji}
                          </div>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      aria-label={`Ngày ${node.day}: ${node.focus}`}
                      onMouseEnter={() => setHoveredDayId(node.id)}
                      onMouseLeave={() => setHoveredDayId((current) => (current === node.id ? null : current))}
                      onFocus={() => setHoveredDayId(node.id)}
                      onBlur={() => setHoveredDayId((current) => (current === node.id ? null : current))}
                      onClick={() => router.push(`/kanji-map/stage?level=${activeLevel.id}&stage=${node.day}`)}
                      className={cn(
                        "relative flex h-16 w-16 items-center justify-center rounded-[20px] border-2 text-[22px] font-bold tabular-nums transition-all duration-300 ease-out focus-visible:outline-none sm:h-[68px] sm:w-[68px]",
                        isHovered ? "scale-[1.28]" : "scale-100",
                      )}
                      style={getNodeStyle(state, activeTone, isHovered, isDark)}
                    >
                      <span>{node.day}</span>
                      {isHovered ? <span className="absolute bottom-2 h-1.5 w-1.5 rounded-full bg-white/90" /> : null}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
