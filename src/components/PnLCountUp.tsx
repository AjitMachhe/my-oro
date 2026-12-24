"use client";

import { useEffect, useState } from "react";
import { animate } from "framer-motion";

export default function PnLCountUp({
  value,
  className = "",
}: {
  value: number;
  className?: string;
}) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const controls = animate(0, value, {
      duration: 1.1,
      ease: "easeOut",
      onUpdate(latest) {
        setDisplay(latest);
      },
    });
    return () => controls.stop();
  }, [value]);

  const isPositive = value > 0;
  const isNegative = value < 0;

  return (
    <span
      className={`${
        isPositive
          ? "text-emerald-600"
          : isNegative
          ? "text-rose-600"
          : "text-slate-500"
      } ${className}`}
    >
      {isPositive ? "+" : ""}$
      {display.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}
    </span>
  );
}