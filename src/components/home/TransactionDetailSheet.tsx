"use client";
import { useState } from "react";
import { motion } from "framer-motion";
import { useRevolutStore } from "@/store/useRevolutStore";
import { formatCurrencyAmount } from "@/utils/formatters";
import { transactionDate, isExternalFlow, exchangeRate } from "@/utils/finance";
import { X } from "@/components/ui/OfficialIcons";
import { BrandIcon } from "@/components/ui/BrandIcon";
import { useClosingScreen } from "@/components/ui/useClosingScreen";
import { useSheetGesture } from "@/components/ui/useSheetGesture";
import { sheetSpring } from "@/components/ui/motion";
import { TransactionRow } from "./ReferenceActivity";

export function TransactionDetailSheet() {
  const state = useRevolutStore();
  const tx = state.selectedTransactionDetail;
  const [pinned, pin] = useState(false),
    [split, showSplit] = useState(false),
    [people, count] = useState(2),
    [options, more] = useState(false);
  const close = useClosingScreen(() =>
    state.setSelectedTransactionDetail(null),
  );
  const gesture = useSheetGesture(close.close);
  if (!tx) return null;
  const person = state.contacts.find((c) => c.id === tx.contactId);
  const merchant =
    !tx.contactId &&
    tx.brand !== "Contact" &&
    tx.category !== "Transfers" &&
    tx.amount < 0 &&
    isExternalFlow(tx);
  const money = (n: number) => formatCurrencyAmount(n, tx.currency);
  const card = state.cards.find((c) => c.id === tx.cardId);
  const history = state.transactions
    .filter(
      (t) =>
        t.title === tx.title &&
        t.currency === tx.currency &&
        t.status === "completed",
    )
    .sort((a, b) => b.rawDate - a.rawDate);
  const included = !state.transactions.find((t) => t.id === tx.id)
    ?.excludedFromAnalytics;
  return (
    <div
      ref={close.props.ref}
      aria-hidden={close.closing}
      className="purchase-layer"
    >
      <motion.div
        className="absolute inset-0 bg-black/50"
        onClick={close.close}
        initial={{ opacity: 0 }}
        animate={{ opacity: close.closing ? 0 : 1 }}
      />
      <motion.section
        role="dialog"
        aria-modal="true"
        aria-label="Transaction details"
        {...gesture.props}
        initial={{ y: "100%" }}
        animate={{ y: close.closing ? "100%" : 0 }}
        transition={sheetSpring}
        onAnimationComplete={close.finish}
        className="purchase no-scrollbar"
        onScroll={(e) => pin(e.currentTarget.scrollTop > 102)}
        style={{
          backgroundImage:
            "linear-gradient(" +
            (person?.avatarColor ||
              (tx.brand === "Kfc"
                ? "#a02443"
                : merchant
                  ? "#20407a"
                  : "#285857")) +
            ", transparent 76cqw)",
        }}
      >
        <header data-pinned={pinned}>
          <button
            className="reference-back"
            aria-label="Close transaction details"
            onClick={close.close}
          >
            <X />
          </button>
          <span {...gesture.handle}>
            {pinned ? tx.title + " · " : ""}Demo activity
          </span>
          <button
            aria-label="Activity options"
            className="reference-back"
            onClick={() => more(!options)}
          >
            •••
          </button>
        </header>
        {options && (
          <div className="purchase-box">
            <button
              onClick={() => {
                state.setSelectedTransactionDetail(null);
                state.setUiPanel("activity");
              }}
            >
              View all demo activity →
            </button>
          </div>
        )}
        <div className="purchase-hero">
          {tx.iconUrl || person?.avatarUrl ? <img src={tx.iconUrl || person?.avatarUrl} alt=""/> :
            person || tx.brand === "Contact" ? <i>{person?.initials || tx.title.trim().split(/\s+/).slice(0,2).map(w=>w[0]).join("")}</i> : <BrandIcon brand={tx.brand} />}
          <h1>{tx.title}</h1>
          <strong>{money(tx.amount)}</strong>
          <p>
            {transactionDate(tx.rawDate)} · {tx.timestamp} · Demo
          </p>
          {merchant && (
            <button onClick={() => showSplit(!split)}>⇆　Split bill</button>
          )}
          {person && (
            <button
              onClick={() => {
                state.setSelectedTransactionDetail(null);
                state.setSelectedContactForTransfer(person);
              }}
            >
              Open conversation
            </button>
          )}
          {split && (
            <div>
              <button disabled={people <= 2} onClick={() => count(people - 1)}>
                −
              </button>{" "}
              {people} people · {money(Math.abs(tx.amount) / people)} each{" "}
              <button onClick={() => count(people + 1)}>+</button>
            </div>
          )}
        </div>
        {merchant && tx.location && (
          <div className="purchase-place">
            <span>●</span>
            <p>{tx.location}</p>
          </div>
        )}
        <section className="purchase-box">
          <div>
            Status{" "}
            <b>
              {tx.status === "pending"
                ? "Pending · May be reversed"
                : tx.status === "reverted"
                  ? "Reversed"
                  : "Completed · Demo"}
            </b>
          </div>
          {person && (
            <div>
              {tx.isIncoming ? "From" : "To"}
              <b>
                {person.name} · {person.badge || "In app"}
              </b>
            </div>
          )}
          {tx.note && (
            <div>
              Note<b>{tx.note}</b>
            </div>
          )}
          {card && (
            <div>
              Card
              <b>
                {card.name} ··{card.last4}
              </b>
            </div>
          )}
          <div>
            Account<b>Personal · {tx.currency}</b>
          </div>
          <details>
            <summary>Statement</summary>
            <p>
              Demo entry · {new Date(tx.rawDate).toLocaleDateString()} ·{" "}
              {tx.subtitle} · {money(tx.amount)}
            </p>
          </details>
          {merchant && !tx.id.startsWith("local-item-") && (
            <div>
              RevPoints
              <b>
                {tx.pointsPurchased ??
                  tx.pointsEarned ??
                  (tx.status === "completed"
                    ? Math.floor(
                        Math.abs(tx.amount) *
                          exchangeRate(state.rates, tx.currency, "RON") *
                          2,
                      ) / 100
                    : 0)}{" "}
                points
              </b>
            </div>
          )}
        </section>
        <section className="purchase-box">
          {isExternalFlow(tx) && (
            <label>
              Include in analytics
              <input
                type="checkbox"
                checked={included}
                onChange={() =>
                  useRevolutStore.setState((s) => ({
                    transactions: s.transactions.map((t) =>
                      t.id === tx.id
                        ? { ...t, excludedFromAnalytics: included }
                        : t,
                    ),
                  }))
                }
              />
            </label>
          )}
          <div>
            Category<b>{tx.category}</b>
          </div>
        </section>
        {merchant && (
          <>
            <h2>Spent at {tx.title}</h2>
            <section className="purchase-box">
              <div>
                All time
                <b>
                  {money(
                    history.reduce((v, t) => v + Math.max(0, -t.amount), 0),
                  )}
                </b>
              </div>
              {history
                .filter((t) => t.id !== tx.id)
                .slice(0, 4)
                .map((t) => (
                  <TransactionRow
                    key={t.id}
                    transaction={{ ...t, date: transactionDate(t.rawDate) }}
                    showDate
                  />
                ))}
            </section>
          </>
        )}
        <button
          className="page-start"
          onClick={() => {
            state.setSelectedTransactionDetail(null);
            state.setUiPanel("help");
          }}
        >
          Get help
        </button>
      </motion.section>
    </div>
  );
}
