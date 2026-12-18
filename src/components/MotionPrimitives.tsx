import { useEffect, useState } from "react";
import { animate, motion, useMotionValue } from "framer-motion";

interface AnimatedNumberProps {
  value: number;
  decimals?: number;
  suffix?: string;
  prefix?: string;
  className?: string;
}

export function AnimatedNumber({
  value,
  decimals = 0,
  suffix = "",
  prefix = "",
  className = "",
}: AnimatedNumberProps) {
  const motionVal = useMotionValue(value);
  const [display, setDisplay] = useState<string>(
    `${prefix}${value.toFixed(decimals)}${suffix}`
  );

  useEffect(() => {
    const controls = animate(motionVal, value, {
      duration: 0.5,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => {
        setDisplay(`${prefix}${latest.toFixed(decimals)}${suffix}`);
      },
    });
    return () => controls.stop();
  }, [value, decimals, prefix, suffix, motionVal]);

  return <span className={`tabular-nums ${className}`}>{display}</span>;
}

interface CircularProgressProps {
  percentage: number;
  size?: number;
  strokeWidth?: number;
  inverted?: boolean;
  label?: string;
}

export function CircularProgress({
  percentage,
  size = 56,
  strokeWidth = 4,
  inverted = false,
  label,
}: CircularProgressProps) {
  const clamped = Math.max(0, Math.min(100, percentage));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={inverted ? "rgba(255,255,255,0.18)" : "#E4E4E7"}
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={inverted ? "#FFFFFF" : "#0A0A0A"}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
        />
      </svg>
      <span
        className={`absolute font-mono text-[11px] font-medium tabular-nums ${
          inverted ? "text-white" : "text-neutral-900"
        }`}
      >
        {label ?? `${Math.round(clamped)}%`}
      </span>
    </div>
  );
}

interface AvatarImageProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function AvatarImage({ size = "md", className = "" }: AvatarImageProps) {
  const [failed, setFailed] = useState(false);

  const dims =
    size === "sm"
      ? "h-8 w-8 text-xs"
      : size === "lg"
      ? "h-10 w-10 text-sm"
      : "h-9 w-9 text-xs";

  return (
    <div
      className={`relative overflow-hidden rounded-full border border-neutral-300 bg-neutral-900 flex items-center justify-center shrink-0 ${dims} ${className}`}
    >
      {!failed ? (
        <img
          src="/src/assets/images/student_avatar_1797588600935.jpg"
          alt="Alex Rivera profile avatar"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover grayscale contrast-110"
        />
      ) : (
        <span className="font-sans font-semibold text-white">AR</span>
      )}
    </div>
  );
}

export const EASE_CURVE = [0.16, 1, 0.3, 1] as const;
