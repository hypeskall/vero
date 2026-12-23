"use client";
import { useState, type ReactNode } from "react";
import type { TabId } from "./BottomTabBar";

// Keep visited screens mounted for scroll and form state. Switch visibility
// in the same commit, including when a second tap interrupts the first.
export function TabScenes({
  active,
  render,
}: {
  active: TabId;
  render: (tab: TabId) => ReactNode;
}) {
  const [visited, setVisited] = useState<TabId[]>([active]);
  if (!visited.includes(active)) setVisited([...visited, active]);

  return (
    <>
      {visited.map((id) => {
        const shown = id === active;
        return (
          <div
            key={id}
            className="tab-scene"
            data-tab-scene={id}
            data-active={shown}
            aria-hidden={!shown}
            ref={(node) => {
              if (node) node.inert = !shown;
            }}
            style={{
              visibility: shown ? "visible" : "hidden",
              pointerEvents: shown ? "auto" : "none",
              zIndex: shown ? 2 : 1,
            }}
          >
            {render(id)}
          </div>
        );
      })}
    </>
  );
}
