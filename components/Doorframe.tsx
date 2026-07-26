"use client";

import { useEffect, useRef, useState } from "react";

export type DoorframeTick = {
  id: string;
  label: string;
  heightCm: number;
  detail?: string;
  emphasis?: "milestone" | "prediction";
};

type DoorframeProps = {
  ticks: DoorframeTick[];
  width?: number;
  rowHeight?: number;
  padding?: number;
  className?: string;
};

export default function Doorframe({
  ticks,
  width = 320,
  rowHeight = 74,
  padding = 40,
  className = "",
}: DoorframeProps) {
  const lineRef = useRef<SVGLineElement>(null);
  const [drawn, setDrawn] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const sortedTicks = [...ticks].sort((a, b) => a.heightCm - b.heightCm);
  const plotHeight = Math.max(sortedTicks.length - 1, 1) * rowHeight;
  const svgHeight = plotHeight + padding * 2;

  const min = sortedTicks.length ? sortedTicks[0].heightCm : 0;
  const max = sortedTicks.length ? sortedTicks[sortedTicks.length - 1].heightCm : 1;
  const span = Math.max(max - min, 1);

  function yFor(heightCm: number): number {
    const fraction = (heightCm - min) / span;
    return svgHeight - padding - fraction * plotHeight;
  }

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(query.matches);
  }, []);

  useEffect(() => {
    if (!lineRef.current) return;
    const length = lineRef.current.getTotalLength();
    lineRef.current.style.strokeDasharray = `${length}`;
    lineRef.current.style.strokeDashoffset = reducedMotion ? "0" : `${length}`;
    if (reducedMotion) {
      setDrawn(true);
      return;
    }
    const frame = requestAnimationFrame(() => {
      if (lineRef.current) {
        lineRef.current.style.transition = "stroke-dashoffset 1.6s ease-out";
        lineRef.current.style.strokeDashoffset = "0";
      }
      setDrawn(true);
    });
    return () => cancelAnimationFrame(frame);
  }, [reducedMotion, svgHeight]);

  return (
    <svg
      viewBox={`0 0 ${width} ${svgHeight}`}
      width={width}
      height={svgHeight}
      className={className}
      role="img"
      aria-label="Doorframe growth ruler"
    >
      <line
        ref={lineRef}
        x1={48}
        y1={padding}
        x2={48}
        y2={svgHeight - padding}
        stroke="#2B2E3A"
        strokeWidth={3}
        strokeLinecap="round"
      />
      {sortedTicks.map((tick, index) => {
        const y = yFor(tick.heightCm);
        const isPrediction = tick.emphasis === "prediction";
        const isMilestone = tick.emphasis === "milestone";
        const strokeColor = isPrediction ? "#E8A33D" : isMilestone ? "#C1435C" : "#2F5233";
        return (
          <g
            key={tick.id}
            style={{
              opacity: drawn || reducedMotion ? 1 : 0,
              transition: `opacity 0.5s ease-out ${0.15 * index}s`,
            }}
          >
            <line
              x1={38}
              y1={y}
              x2={58}
              y2={y}
              stroke={strokeColor}
              strokeWidth={isPrediction ? 2 : 3}
              strokeDasharray={isPrediction ? "4 3" : undefined}
              strokeLinecap="round"
            />
            <text
              x={66}
              y={y - 6}
              fontSize={11}
              fontFamily="var(--font-mono)"
              fill="#6B6F76"
            >
              {tick.label}
            </text>
            <text
              x={66}
              y={y + 12}
              fontSize={13}
              fontFamily="var(--font-mono)"
              fill="#2B2E3A"
              fontWeight={600}
            >
              {tick.heightCm.toFixed(1)} cm
              {tick.detail ? `  ·  ${tick.detail}` : ""}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
