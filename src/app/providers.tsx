"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Theme } from "@astryxdesign/core/theme";
import { LinkProvider } from "@astryxdesign/core/Link";
import { themes, defaultThemeSlug } from "@/astryx-themes";

type ColorMode = "light" | "dark";

const STORAGE_KEY = "stackshade-theme";

const ColorModeContext = createContext<{ mode: ColorMode; toggle: () => void }>({
  mode: "light",
  toggle: () => {},
});

export function useColorMode() {
  return useContext(ColorModeContext);
}

function initialMode(): ColorMode {
  if (typeof document === "undefined") return "light";
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

export function Providers({ children }: { children: React.ReactNode }) {
  // Server and first client render agree on "light"; the saved/OS mode is
  // applied right after hydration (the pre-paint script in layout.tsx has
  // already set data-theme on <html>, so the page does not flash).
  const [mode, setMode] = useState<ColorMode>("light");

  useEffect(() => {
    setMode(initialMode());
  }, []);

  useEffect(() => {
    // Legacy `.dark` class keeps the Excalidraw canvas in sync with the theme.
    document.documentElement.classList.toggle("dark", mode === "dark");
  }, [mode]);

  const toggle = useCallback(() => {
    setMode((current) => {
      const next = current === "dark" ? "light" : "dark";
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Storage can be unavailable (private mode); the toggle still works.
      }
      return next;
    });
  }, []);

  return (
    <ColorModeContext.Provider value={{ mode, toggle }}>
      <Theme theme={themes[defaultThemeSlug]} mode={mode}>
        <LinkProvider component={Link}>{children}</LinkProvider>
      </Theme>
    </ColorModeContext.Provider>
  );
}
