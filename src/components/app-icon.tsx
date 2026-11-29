"use client";

import { Icon, type IconProps } from "@astryxdesign/core/Icon";
import {
  ArrowRight,
  BookOpen,
  Compass,
  ExternalLink,
  Github,
  Globe,
  GraduationCap,
  Layers,
  PlayCircle,
  Rss,
  Shapes,
  Wrench,
  Youtube,
} from "lucide-react";

/**
 * Lucide icons by name, for server components. Server components cannot pass
 * an icon component into Astryx's client <Icon>, so they pass a name instead.
 * Add an icon here when a server component needs a new one.
 */
const ICONS = {
  ArrowRight,
  BookOpen,
  Compass,
  ExternalLink,
  Github,
  Globe,
  GraduationCap,
  Layers,
  PlayCircle,
  Rss,
  Shapes,
  Wrench,
  Youtube,
} as const;

export type AppIconName = keyof typeof ICONS;

export function AppIcon({ name, ...props }: { name: AppIconName } & Omit<IconProps, "icon">) {
  return <Icon icon={ICONS[name]} {...props} />;
}
