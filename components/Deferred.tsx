"use client";
import dynamic from "next/dynamic";
// Keep the archived trajectories out of the other chapters' client bundles.
export const Explorer = dynamic(() =>
  import("./Explorer").then((m) => m.Explorer),
);
export const PerformanceLab = dynamic(() => import("./PerformanceLab"));
