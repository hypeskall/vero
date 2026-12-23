"use client";
import {
  ChevronRight,
  X,
  Coins,
  PiggyBank,
} from "@/components/ui/OfficialIcons";
import { useState, useRef, useLayoutEffect } from "react";
import {
  motion,
  animate,
  useMotionValue,
  useTransform,
  useReducedMotion,
  AnimatePresence,
} from "framer-motion";
import { useRevolutStore } from "@/store/useRevolutStore";
import { AppHeader } from "./AppHeader";
import {
  BankGlyph,
  PlusGlyph as Plus,
  MoveGlyph as Shuffle,
  MoreGlyph as MoreHorizontal,
} from "@/components/ui/ReferenceIcons";
import { AnimatedAmount } from "@/components/ui/AnimatedAmount";
import { TransactionRow } from "./ReferenceActivity";
import { CardPreview } from "@/components/cards/CardPreview";
import { formatCurrencyAmount } from "@/utils/formatters";
import {
  wealthSummary,
  transactionDate,
  personalTransaction,
  isExternalFlow,
  exchangeRate,
  roundMoney,
} from "@/utils/finance";
import { presentationIban } from "@/data/account-details";
import { TabId } from "@/components/navigation/BottomTabBar";
import { OfficialIcon } from "@/components/ui/ReferenceIcons";
import { BrandIcon } from "@/components/ui/BrandIcon";
import { LightRays } from "@/components/ui/LightRays";

export function PersonalHome({
  onNavigate,
  welcoming,
}: {
  welcoming: boolean;
  onNavigate: (tab: TabId) => void;
}) {
  const state = useRevolutStore();
  const [showPromo, setShowPromo] = useState(true);
  const [promoPage, setPromoPage] = useState(0);
  const promotions = [
    {
      title: "Settle up without the stress",
      desc: "Get paid back in a tap for one-off or ongoing expenses",
      icon: "people",
      action: () => state.setUiPanel("joint"),
    },
    {
      title: "Redeem RevPoints for data",
      desc: "Use your points for discounts on data plans. T&Cs apply",
      icon: "sim-card",
      action: () => state.setUiPanel("rewards"),
    },
    {
      title: "Your wallet, race-ready",
      desc: "Discover your virtual cards and manage your wallet",
      icon: "card",
      action: () => state.setWalletOpen(true),
    },
    {
      title: "Turn RevPoints into discounts",
      desc: "Redeem your points as discounts with Revolut Pay. T&Cs apply",
      icon: "rev-points",
      action: () => state.setUiPanel("rewards"),
    },
  ];
  const [cardPage, setCardPage] = useState(0);
  const currencies = ["GBP", "USD", "EUR", "RON"] as const;
  const pages = [...currencies, "all", "savings", "joint"] as const;
  const page = state.overview || state.activeCurrency;
  const idx = pages.indexOf(page);
  const x = useMotionValue(0);
  const reduced = useReducedMotion();
  const [paging, setPaging] = useState(false);
  const [warning, setWarning] = useState(true);
  const pointer = useRef<{
    id: number;
    start: number;
    y: number;
    last: number;
    t: number;
    v: number;
    locked: boolean;
  } | null>(null);
  const suppress = useRef(false);
  const interrupted = useRef(0);
  const track = useRef<HTMLDivElement>(null);
  const pageWidth = () => track.current?.clientWidth || 384;
  const select = (index: number) => {
    const dest = pages[index];
    if (dest === "savings" || dest === "joint" || dest === "all")
      state.setOverview(dest);
    else state.setActiveCurrency(dest);
  };
  const settle = (step: number) => {
    pointer.current = null;
    if (step) {
      x.jump(x.get() + step * pageWidth());
      select(idx + step);
    }
    if (reduced) {
      x.jump(0);
      setPaging(false);
      return;
    }
    animate(x, 0, {
      type: "spring",
      stiffness: 375,
      damping: 38,
      onComplete: () => setPaging(false),
    });
  };
  useLayoutEffect(() => {
    if (!paging) x.jump(0);
  }, [idx, paging, x]);
  const all = Object.values(state.accounts).reduce(
    (v, a) => v + a.balance * exchangeRate(state.rates, a.currency, "RON"),
    0,
  );
  const turns = useTransform(x, (v) => v / pageWidth());
  const mainAlpha = useTransform(turns, [-1, 0, 1], [0, 1, 0]);
  const prevAlpha = useTransform(turns, [0, 1], [0, 1]);
  const nextAlpha = useTransform(turns, [-1, 0], [1, 0]);
  const wealth = wealthSummary(state);
  const { cash, total } = wealth;
  const monthStart = new Date(
    new Date().getFullYear(),
    new Date().getMonth() - 1,
    1,
  ).getTime();
  const monthEnd = new Date(
    new Date().getFullYear(),
    new Date().getMonth(),
    1,
  ).getTime();
  const monthChange = roundMoney(
    state.transactions
      .map(personalTransaction)
      .filter(
        (t) =>
          (isExternalFlow(t) || t.kind === "asset-transfer") &&
          t.status === "completed" &&
          t.rawDate >= monthStart &&
          t.rawDate < monthEnd,
      )
      .reduce(
        (sum, t) =>
          sum + t.amount * exchangeRate(state.rates, t.currency, "RON"),
        0,
      ),
  );
  const actions = [
    {
      label: "Add money",
      Icon: Plus,
      action: () => state.setAddMoneyOpen(true),
    },
    { label: "Move", Icon: Shuffle, action: () => state.setExchangeOpen(true) },
    {
      label: "Details",
      Icon: BankGlyph,
      action: () => state.setHomeTool("details"),
    },
    {
      label: "More",
      Icon: MoreHorizontal,
      action: () => state.setHomeTool("more"),
    },
  ];
  const activity = (currency: typeof page) =>
    state.transactions
      .map(personalTransaction)
      .map((tx) => ({ ...tx, date: transactionDate(tx.rawDate) }))
      .sort((a, b) => b.rawDate - a.rawDate)
      .filter(
        (tx) =>
          (currency === "all" || tx.currency === currency) &&
          tx.kind !== "asset-transfer",
      )
      .slice(0, 2);
  return (
    <div
      className={
        "reference-home no-scrollbar " +
        (welcoming ? "await-home" : "reveal-home")
      }
    >
      {pages.map(
        (kind, i) =>
          Math.abs(i - idx) <= 1 &&
          (i === idx || paging) && (
            <motion.div
              key={kind}
              className="sky"
              style={{
                opacity:
                  i === idx ? mainAlpha : i < idx ? prevAlpha : nextAlpha,
              }}
            >
              <LightRays theme={kind} />
            </motion.div>
          ),
      )}
      <AppHeader />
      <div
        className="page-window"
        ref={track}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          suppress.current = false;
          pointer.current = {
            id: e.pointerId,
            start: e.clientX,
            y: e.clientY,
            last: e.clientX,
            t: e.timeStamp,
            v: 0,
            locked: false,
          };
        }}
        onPointerMove={(e) => {
          const p = pointer.current;
          if (!p || p.id !== e.pointerId) return;
          let dx = e.clientX - p.start;
          const dy = e.clientY - p.y;
          if (!p.locked) {
            if (Math.hypot(dx, dy) < 8) return;
            if (Math.abs(dy) >= Math.abs(dx)) {
              pointer.current = null;
              return;
            }
            e.currentTarget.setPointerCapture(e.pointerId);
            p.locked = true;
            suppress.current = true;
            setPaging(true);
            x.stop();
            interrupted.current = x.get();
          }
          p.v = (e.clientX - p.last) / Math.max(1, e.timeStamp - p.t);
          p.last = e.clientX;
          p.t = e.timeStamp;
          dx += interrupted.current;
          if ((idx === 0 && dx > 0) || (idx === pages.length - 1 && dx < 0))
            dx *= 0.17;
          x.set(Math.max(-pageWidth(), Math.min(pageWidth(), dx)));
        }}
        onClickCapture={(e) => {
          if (suppress.current && e.detail) {
            e.preventDefault();
            e.stopPropagation();
            suppress.current = false;
          }
        }}
        onPointerUp={(e) => {
          const p = pointer.current;
          if (!p || p.id !== e.pointerId) return;
          pointer.current = null;
          if (!p.locked) return;
          const projected = x.get() + (e.timeStamp - p.t < 90 ? p.v * 120 : 0);
          settle(
            Math.abs(projected) > pageWidth() * 0.27 &&
              Math.sign(projected) === Math.sign(x.get())
              ? projected < 0 && idx < pages.length - 1
                ? 1
                : projected > 0 && idx > 0
                  ? -1
                  : 0
              : 0,
          );
        }}
        onPointerCancel={() => {
          if (pointer.current?.locked) settle(0);
          pointer.current = null;
        }}
        onLostPointerCapture={(e) => {
          if (e.target === e.currentTarget && pointer.current?.locked)
            settle(0);
        }}
      >
        <motion.div style={{ x }} className="page-track">
          {pages.map((kind, i) => {
            if (i !== idx && (!paging || Math.abs(i - idx) > 1)) return null;
            const special = kind === "savings" || kind === "joint";
            const account =
              kind === "all" || kind === "savings" || kind === "joint"
                ? state.accounts.RON
                : state.accounts[kind];
            const [whole, cents] = new Intl.NumberFormat("ro-RO", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })
              .format(kind === "all" ? all : account.balance)
              .split(",");
            return (
              <div
                key={kind}
                data-page={kind}
                style={
                  i === idx
                    ? {}
                    : {
                        position: "absolute",
                        top: 0,
                        width: "100%",
                        left: (i - idx) * 100 + "%",
                        pointerEvents: "none",
                      }
                }
                aria-hidden={i !== idx}
              >
                <section
                  className="reference-balance"
                  aria-label="Personal balance"
                >
                  {special ? (
                    <>
                      <h2>{kind === "joint" ? "Joint" : "Savings & Funds"}</h2>
                      <p>
                        {kind === "joint"
                          ? "Banking made for two"
                          : "Put your money to work"}
                      </p>
                    </>
                  ) : (
                    <>
                      <h1>
                        Demo · Personal · {kind === "all" ? "All accounts" : kind}
                      </h1>
                      <div
                        className="reference-amount"
                        style={{
                          fontSize:
                            Math.min(11.8, 112 / (whole.length + 3)) + "cqw",
                        }}
                      >
                        <AnimatedAmount value={whole} />
                        <small>
                          <AnimatedAmount value={"," + cents} />{" "}
                          {account.symbol}
                        </small>
                      </div>
                      <button
                        className="reference-iban"
                        onClick={(e) => {
                          const box =
                            e.currentTarget.closest<HTMLElement>(".app-phone")!;
                          const origin =
                            e.currentTarget.getBoundingClientRect();
                          box.style.setProperty("--origin-x", "50%");
                          box.style.setProperty(
                            "--origin-y",
                            origin.top - box.getBoundingClientRect().top + "px",
                          );
                          state.setHomeTool("details");
                        }}
                      >
                        <BankGlyph />
                        <span>{presentationIban}</span>
                      </button>
                    </>
                  )}
                  <button
                    className="reference-accounts"
                    onClick={() => state.setAccountsDrawerOpen(true)}
                    aria-label="Accounts"
                  >
                    {paging
                      ? pages.map((k, j) => (
                          <i key={k} className={j === i ? "lit" : ""} />
                        ))
                      : "Accounts"}
                    <span>{pages.length}</span>
                  </button>
                </section>
                {special ? (
                  <>
                    <button
                      className="page-start"
                      onClick={() =>
                        kind === "joint"
                          ? state.setUiPanel("joint")
                          : state.openTrade("SAVINGS")
                      }
                    >
                      {kind === "joint"
                        ? "Manage joint account"
                        : "Get started"}
                    </button>
                    <section className="reference-feed page-info">
                      {(kind === "joint"
                        ? [
                            "Joint balance · " +
                              formatCurrencyAmount(state.jointBalance, "RON"),
                            "Move money together",
                            "Shared expenses",
                          ]
                        : [
                            "For every kind of goal",
                            "Spread your savings",
                            "Flexible access",
                          ]
                      ).map((label, k) => (
                        <button
                          key={label}
                          onClick={() =>
                            kind === "joint"
                              ? state.setUiPanel("joint")
                              : state.openTrade("SAVINGS")
                          }
                        >
                          <Coins />
                          {label}
                          <ChevronRight />
                        </button>
                      ))}
                    </section>
                  </>
                ) : (
                  <>
                    <div className="reference-actions">
                      {actions.map(({ label, Icon, action }) => (
                        <button
                          key={label}
                          aria-label={label}
                          data-home-more={label === "More" ? "true" : undefined}
                          onClick={(e) => {
                            const r = e.currentTarget
                                .querySelector("i")!
                                .getBoundingClientRect(),
                              box = e.currentTarget
                                .closest(".app-phone")!
                                .getBoundingClientRect();
                            const el =
                              e.currentTarget.closest<HTMLElement>(
                                ".app-phone",
                              )!;
                            el.style.setProperty(
                              "--origin-x",
                              r.left + r.width / 2 - box.left + "px",
                            );
                            el.style.setProperty(
                              "--origin-y",
                              r.top + r.height / 2 - box.top + "px",
                            );
                            action();
                          }}
                        >
                          <i>
                            <Icon />
                          </i>
                          <span>{label}</span>
                        </button>
                      ))}
                    </div>
                    <AnimatePresence>
                      {warning && kind === "RON" && (
                        <motion.div
                          className={state.localProfile ? "scam-tip premium-tip" : "scam-tip"}
                          initial={false}
                          exit={{ height: 0, opacity: 0, marginTop: 0 }}
                        >
                          <button
                            aria-label="Dismiss reminder"
                            onClick={() => setWarning(false)}
                          >
                            <X />
                          </button>
                          {state.localProfile ? (
                            <button onClick={() => state.setUiPanel("plan")}>
                              <strong>You hit a 7-day streak</strong>
                              <span>Explore two months of Premium in the demo.</span>
                              <i aria-hidden="true">Revolut</i>
                            </button>
                          ) : (
                            <>
                              <p>If it seems too good to be true<br />Spot scams before you pay</p>
                              <button onClick={() => state.setUiPanel("help")}>
                                Learn more about fraud
                              </button>
                            </>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                    <motion.section
                      layout="position"
                      className="reference-feed"
                      aria-label="Recent activity"
                    >
                      {activity(kind).map((tx) => (
                        <TransactionRow key={tx.id} transaction={tx} showDate />
                      ))}
                      <button
                        className="reference-see-all"
                        onClick={() => state.setUiPanel("activity")}
                      >
                        {activity(kind).length ? "See all" : "View activity"}{" "}
                        <ChevronRight size={15} />
                      </button>
                    </motion.section>
                  </>
                )}
              </div>
            );
          })}
        </motion.div>
      </div>
      {showPromo && (
        <>
          <motion.section
            className="reference-promo home-promo-carousel"
            style={{
              backgroundImage:
                "linear-gradient(#0003,transparent,#000b),url(/" +
                ["ridge", "flight", "city", "stay"][promoPage] +
                ".jpg)",
            }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.08}
            onDragEnd={(ev, info) => {
              if (ev.type.endsWith("cancel")) return;
              if (Math.abs(info.offset.x) > 40)
                setPromoPage((promoPage + (info.offset.x < 0 ? 1 : 3)) % 4);
            }}
          >
            <button
              className="reference-promo-close"
              aria-label="Dismiss promotion"
              onClick={() => setShowPromo(false)}
            >
              <X />
            </button>
            <button onClick={promotions[promoPage].action}>
              <strong>{promotions[promoPage].title}</strong>
              <span>{promotions[promoPage].desc}</span>
              <b>
                <OfficialIcon name={promotions[promoPage].icon} />
              </b>
            </button>
          </motion.section>
          <div className="reference-carousel-dots home-promo-dots">
            {promotions.map((p, i) => (
              <button
                key={p.title}
                aria-label={`Promotion ${i + 1}`}
                aria-pressed={i === promoPage}
                onClick={() => setPromoPage(i)}
              />
            ))}
          </div>
        </>
      )}
      <section className="reference-widgets">
        <button
          className="reference-joint"
          onClick={() => state.setUiPanel("joint")}
        >
          <span className="joint-avatar">M</span>
          <span>Joint</span>
          <strong>{formatCurrencyAmount(state.jointBalance, "RON")}</strong>
          <i>
            <Plus />
          </i>
        </button>
        <section className="reference-widget">
          <button
            className="reference-widget-title"
            onClick={() => state.setWalletOpen(true)}
          >
            Cards <ChevronRight size={19} />
          </button>
          <motion.div
            key={cardPage}
            className="reference-mini-cards"
            initial={{ opacity: 0, x: 15 }}
            animate={{ opacity: 1, x: 0 }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.1}
            onDragEnd={(ev, info) => {
              if (ev.type.endsWith("cancel")) return;
              if (Math.abs(info.offset.x) > 40)
                setCardPage((cardPage + (info.offset.x < 0 ? 1 : 2)) % 3);
            }}
          >
            {[
              ["card-blood", "card-shopping-blue", "card-shirt"],
              ["card-surge", "card-orange", "card-lavender"],
              ["card-disposable"],
            ][cardPage]
              .flatMap((id) =>
                state.cards.filter((card) => card.id === id && !card.archived),
              )
              .map((card) => (
                <button
                  key={card.id}
                  onClick={() => state.openWalletCard(card.id)}
                >
                  <CardPreview card={card} />
                  <span>{card.name}</span>
                  <small>··{card.last4}</small>
                </button>
              ))}
          </motion.div>
          <div className="reference-carousel-dots">
            {[0, 1, 2].map((index) => (
              <button
                key={index}
                aria-label={`Card page ${index + 1}`}
                aria-pressed={index === cardPage}
                onClick={() => setCardPage(index)}
              />
            ))}
          </div>
        </section>
        <section className="reference-widget reference-wealth">
          <button
            className="reference-widget-title"
            onClick={() => state.setAccountsDrawerOpen(true)}
          >
            Total wealth <ChevronRight size={19} />
          </button>
          <strong>
            {formatCurrencyAmount(total, "RON", {
              showDecimalsIfZero: false,
            })}
          </strong>
          <p className="wealth-period">
            <span className={monthChange >= 0 ? "positive" : "negative"}>
              {monthChange >= 0 ? "▲" : "▼"}{" "}
              {formatCurrencyAmount(Math.abs(monthChange), "RON")}
            </span>{" "}
            · Past month
          </p>
          <button onClick={() => state.setAccountsDrawerOpen(true)}>
            <i>
              <Coins />
            </i>
            <span>Cash</span>
            <span>{formatCurrencyAmount(cash, "RON")}</span>
          </button>
          <button onClick={() => state.openTrade("SAVINGS")}>
            <i>
              <PiggyBank />
            </i>
            <span>
              Savings & Funds
              <small>
                Earn up to 4,25% p.a. with savings or invest in low-risk funds
              </small>
            </span>
            <ChevronRight />
          </button>
          {[
            {
              title: "Loan",
              desc: "Get a low-rate loan up to 200.000 lei",
              icon: "credit",
              color: "#c6dc06",
              action: () => onNavigate("credit"),
            },
            {
              title: "Invest",
              desc: "Invest for as little as 1 lei",
              icon: "line-chart",
              color: "#26aff0",
              action: () => onNavigate("invest"),
            },
            {
              title: "Crypto",
              desc: formatCurrencyAmount(wealth.crypto, "RON", {
                showDecimalsIfZero: false,
              }),
              icon: "bitcoin",
              color: "#ba4feb",
              action: () => onNavigate("cards"),
            },
            {
              title: "Linked",
              desc: "Link external accounts",
              icon: "link",
              color: "#21bdc6",
              action: () => state.setUiPanel("linked"),
            },
          ].map((item) => (
            <button key={item.title} onClick={item.action}>
              <i style={{ background: item.color }}>
                <OfficialIcon name={item.icon} />
              </i>
              <span>
                {item.title}
                <small>{item.desc}</small>
              </span>
              <ChevronRight />
            </button>
          ))}
        </section>
        <HomeExtras />
      </section>
    </div>
  );
}

function HomeExtras() {
  const state = useRevolutStore();
  const [editing, edit] = useState(false),
    [widgets, set] = useState<string[]>(() => {
      try {
        return (
          JSON.parse(localStorage.getItem("revo-home-widgets") || "null") ?? [
            "Spent",
            "Watchlist",
          ]
        );
      } catch {
        return ["Spent", "Watchlist"];
      }
    });
  useLayoutEffect(() => {
    try {
      localStorage.setItem("revo-home-widgets", JSON.stringify(widgets));
    } catch {}
  }, [widgets]);
  const now = Date.now();
  const values = Array.from({ length: 14 }, (_, i) =>
    state.transactions
      .filter(
        (t) =>
          t.status === "completed" &&
          t.currency === state.activeCurrency &&
          t.amount < 0 &&
          !t.excludedFromAnalytics &&
          isExternalFlow(t) &&
          t.rawDate >= now - 14 * 86400000 &&
          t.rawDate <= now - (13 - i) * 86400000,
      )
      .reduce((v, t) => v - t.amount, 0),
  );
  return (
    <>
      {widgets.includes("Spent") && (
        <button
          className="reference-widget home-chart"
          onClick={() => state.setHomeTool("analytics")}
        >
          <span>Spent · 14 days</span>
          <strong>
            {formatCurrencyAmount(values[13], state.activeCurrency)}
          </strong>
          <svg viewBox="0 0 145 60">
            <polyline
              pathLength="1"
              points={values
                .map(
                  (v, i) =>
                    i * 11 + "," + (56 - (v * 51) / Math.max(1, ...values)),
                )
                .join(" ")}
              fill="none"
              stroke="white"
            />
          </svg>
        </button>
      )}
      {widgets.includes("Watchlist") && (
        <section className="reference-widget page-info">
          <h3>Watchlist</h3>
          {["NVDA", "EXI2"].map((sym) => (
            <button key={sym} onClick={() => state.openTrade(sym)}>
              <BrandIcon brand={sym} />
              {sym}
              <ChevronRight />
            </button>
          ))}
        </section>
      )}
      <button className="page-start" onClick={() => edit(!editing)}>
        {editing ? "Done" : "+ Add widgets"}
      </button>
      {editing &&
        ["Spent", "Watchlist"].map((w) => (
          <button
            className="page-start"
            key={w}
            onClick={() =>
              set(
                widgets.includes(w)
                  ? widgets.filter((item) => item !== w)
                  : [...widgets, w],
              )
            }
          >
            {widgets.includes(w) ? "Remove" : "Add"} {w}
          </button>
        ))}
    </>
  );
}
