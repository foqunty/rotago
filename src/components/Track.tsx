"use client";
import { useEffect } from "react";
import { track } from "@/lib/client";

export function Track({ name, props }: { name: string; props?: Record<string, string | number | boolean> }) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { track(name, props); }, [name]);
  return null;
}
