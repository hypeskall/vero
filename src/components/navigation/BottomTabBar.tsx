"use client";
import { useLayoutEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { RevolutLogo } from "@/components/ui/RevolutLogo";
import {
  InvestGlyph,
  PaymentsGlyph,
  PointsGlyph,
  CreditGlyph,
  CryptoGlyph,
} from "@/components/ui/ReferenceIcons";
import { useRevolutStore } from "@/store/useRevolutStore";
export type TabId = "home" | "credit" | "invest" | "transfer" | "cards" | "hub";
export function BottomTabBar({
  activeTab,
  onTabChange,
  hidden = false,
  blocked = false,
}: {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  hidden?: boolean;
  blocked?: boolean;
}) {
  const compactTabs = useRef(new Set<TabId>());
  const [compact, setCompact] = useState(false);
  useLayoutEffect(() => {
    const scene = document.querySelector<HTMLElement>(
      '[data-tab-scene][data-active="true"]',
    );
    const el =
      scene?.querySelector<HTMLElement>(".reference-header")?.parentElement ??
      scene?.firstElementChild;
    if (!el) return;
    const position = () =>
      Math.min(
        Math.max(0, el.scrollTop),
        Math.max(0, el.scrollHeight - el.clientHeight),
      );
    let last = position(),
      travel = 0;
    function change(next: boolean) {
      if (next) compactTabs.current.add(activeTab);
      else compactTabs.current.delete(activeTab);
      setCompact(next);
    }
    change(last > 12 && compactTabs.current.has(activeTab));
    const onScroll = () => {
      const y = position(),
        delta = y - last;
      last = y;
      if (hidden || scene?.closest("[inert]")) return;
      travel = delta * travel < 0 ? delta : travel + delta;
      if (y < 12 || travel < -30) change(false);
      else if (y > 54 && travel > 38) change(true);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [activeTab, hidden]);
  const unread = useRevolutStore((state) =>
    state.contacts.some((contact) => contact.unread),
  );
  const tabs = [
    { id: "home" as const, label: "Home", Icon: RevolutLogo },
    { id: "credit" as const, label: "Credit", Icon: CreditGlyph },
    { id: "invest" as const, label: "Invest", Icon: InvestGlyph },
    { id: "transfer" as const, label: "Payments", Icon: PaymentsGlyph },
    { id: "cards" as const, label: "Crypto", Icon: CryptoGlyph },
    { id: "hub" as const, label: "RevPoints", Icon: PointsGlyph },
  ];
  return (
    <motion.nav
      aria-label="Main navigation"
      aria-hidden={hidden || blocked}
      className="reference-dock"
      data-compact={compact}
      initial={false}
      animate={{
        y: hidden ? 130 : 0,
        opacity: hidden ? 0 : 1,
        pointerEvents: hidden || blocked ? "none" : "auto",
      }}
      transition={{ type: "spring", stiffness: 400, damping: 35 }}
    >
      {tabs.map(({ id, label, Icon }) => (
        <motion.button
          whileTap={{ scale: 0.94 }}
          transition={{ type: "spring", stiffness: 500, damping: 30 }}
          aria-label={label}
          aria-current={id === activeTab ? "page" : undefined}
          tabIndex={hidden || blocked ? -1 : 0}
          key={id}
          onClick={() => onTabChange(id)}
        >
          {id === activeTab && (
            <motion.i
              layoutId="activeTabPill"
              transition={{ type: "spring", stiffness: 380, damping: 32 }}
            />
          )}
          <span className="dock-glyph">
            <Icon className="dock-icon" />
            {id === "transfer" && unread && <b />}
          </span>
          <span className="dock-label">{label}</span>
        </motion.button>
      ))}
    </motion.nav>
  );
}
