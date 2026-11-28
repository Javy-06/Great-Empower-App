import {
  Compass,
  GraduationCap,
  House,
  ShieldCheck,
  SlidersHorizontal,
  type LucideIcon,
} from "lucide-react";
import { msg } from "@/i18n/msg";

export type NavKey = "home" | "learn" | "simulate" | "analyze" | "guide";

/** The five primary destinations. Rewards is a hub, not a tab; the game opens in its own shell. */
export const primaryNav: Array<{
  key: NavKey;
  label: string;
  icon: LucideIcon;
  description: string;
}> = [
  { key: "home", label: msg("Home"), icon: House, description: "Wellness overview" },
  { key: "learn", label: msg("Learn"), icon: GraduationCap, description: "Lessons & quizzes" },
  {
    key: "simulate",
    label: msg("Simulate"),
    icon: SlidersHorizontal,
    description: "Calculators & scenarios",
  },
  // Key stays "analyze" internally; the destination is presented (and routed) as Protect.
  { key: "analyze", label: msg("Protect"), icon: ShieldCheck, description: "Check, explore, compare" },
  { key: "guide", label: msg("Guide"), icon: Compass, description: "Knowledge centre" },
];
