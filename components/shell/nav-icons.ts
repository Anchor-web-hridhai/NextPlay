import {
  ClipboardList,
  Dumbbell,
  HeartPulse,
  Home,
  MessageSquare,
  Search,
  Sparkles,
  Target,
  Trophy,
  type LucideIcon,
} from "lucide-react";

import type { NavIcon } from "@/lib/constants";

/**
 * Maps the serialisable icon names in `lib/constants.ts` to components, so the
 * nav configuration itself stays importable from server components.
 */
export const NAV_ICONS: Record<NavIcon, LucideIcon> = {
  home: Home,
  search: Search,
  target: Target,
  sparkles: Sparkles,
  message: MessageSquare,
  clipboard: ClipboardList,
  dumbbell: Dumbbell,
  heart: HeartPulse,
  trophy: Trophy,
};
