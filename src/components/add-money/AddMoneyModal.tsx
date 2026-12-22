"use client";
import { useEffect, useState, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ChevronDown,
  Delete,
  X,
} from "@/components/ui/OfficialIcons";
import { useRevolutStore } from "@/store/useRevolutStore";
import { formatCurrencyAmount } from "@/utils/formatters";
import { AnimatedAmount } from "@/components/ui/AnimatedAmount";
import { useClosingScreen } from "@/components/ui/useClosingScreen";
import { useSheetGesture } from "@/components/ui/useSheetGesture";
import { CardPreview } from "@/components/cards/CardPreview";

export function AddMoneyModal() {
  const state = useRevolutStore();
  const transition = useClosingScreen(() => state.setAddMoneyOpen(false));
  const gesture = useSheetGesture(transition.close);
  const [input, setInput] = useState("0");
  const [open, pad] = useState(false);
  const [picker, show] = useState<"choose" | "review" | null>(null);
  const cards = state.cards.filter(
    (c) => !c.archived && !c.isFrozen && c.onlineEnabled !== false,
  );
  const current = cards.find((c) => c.id === state.topUpCardId) || cards[0];
  const [operator, setOperator] = useState<string | null>(null);
  const [operand, setOperand] = useState<number | null>(null);
  const [replace, setReplace] = useState(false);
  const [error, setError] = useState("");
  const overlayOpen = !!picker;
  const backgroundRef = (node: HTMLElement | null) => {
    if (node) node.inert = overlayOpen;
  };
  const amount = Number(input.replace(",", "."));
  const digit = (value: string) => {
    setError("");
    if (value === ".") {
      if (replace) {
        setInput("0.");
        setReplace(false);
      } else if (!input.includes(".")) setInput(input + ".");
      return;
    }
    if (replace || input === "0") {
      setInput(value);
      setReplace(false);
    } else if (
      input.length < 12 &&
      (!input.includes(".") || input.split(".")[1].length < 2)
    )
      setInput(input + value);
  };
  const calculate = (next: string) => {
    let result = amount;
    if (operator && operand !== null && !replace) {
      result =
        operator === "+"
          ? operand + amount
          : operator === "−"
            ? operand - amount
            : operator === "×"
              ? operand * amount
              : operand / amount;
    }
    if (!Number.isFinite(result) || result < 0 || result > 999999999) {
      setError("Enter a valid amount");
      return;
    }
    setInput(String(Math.round(result * 100) / 100));
    setOperand(next === "=" ? null : result);
    setOperator(next === "=" ? null : next);
    setReplace(true);
  };
  useEffect(() => {
    if (state.isAddMoneyOpen) {
      const blood = useRevolutStore
        .getState()
        .cards.find(
          (card) =>
            card.id === "card-blood" &&
            !card.archived &&
            !card.isFrozen &&
            card.onlineEnabled !== false,
        );
      if (blood) useRevolutStore.getState().setTopUpCard(blood.id);
      show(null);
      setError("");
    }
  }, [state.isAddMoneyOpen]);
  useEffect(() => {
    if (!state.isAddMoneyOpen || !!picker || transition.closing) return;
    const handle = (event: KeyboardEvent) => {
      if (picker) {
        if (event.key === "Escape") show(null);
        return;
      }
      if (/^[0-9.,]$/.test(event.key)) pad(true);
      if (/^[0-9]$/.test(event.key)) {
        event.preventDefault();
        digit(event.key);
      } else if (event.key === "." || event.key === ",") {
        event.preventDefault();
        digit(".");
      } else if (event.key === "Backspace") {
        event.preventDefault();
        setInput((value) => (value.length > 1 ? value.slice(0, -1) : "0"));
      } else if (event.key === "Escape") open ? pad(false) : transition.close();
      else if (event.key === "Enter") pad(false);
      else if ("+-*/=".includes(event.key))
        calculate(["+", "−", "×", "÷", "="]["+-*/=".indexOf(event.key)]);
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  });
  return (
    <motion.section
      {...transition.props}
      {...gesture.props}
      onAnimationComplete={transition.finish}
      initial={{ y: "100%" }}
      animate={{ y: transition.closing ? "100%" : 0 }}
      transition={{ type: "spring", stiffness: 340, damping: 34 }}
      role="dialog"
      aria-modal="true"
      aria-label="Add money"
      className="reference-add-money"
      data-open={open}
      onClick={(e) => {
        if (e.target === e.currentTarget) pad(false);
      }}
    >
      {!overlayOpen && (
        <div
          {...gesture.handle}
          className="screen-sheet-grab"
          aria-hidden="true"
        />
      )}
      <header aria-hidden={overlayOpen} ref={backgroundRef}>
        <button
          className="reference-back"
          aria-label="Close add money"
          onClick={() => transition.close()}
        >
          <ArrowLeft />
        </button>
        <div>
          <h1>Add money</h1>
          <p>
            Balance:{" "}
            {formatCurrencyAmount(
              state.accounts[state.activeCurrency].balance,
              state.activeCurrency,
            )}
          </p>
        </div>
        <span />
      </header>
      <div
        className="reference-topup-main"
        aria-hidden={overlayOpen}
        ref={backgroundRef}
      >
        <button
          aria-label="Edit amount"
          className="reference-topup-amount"
          onClick={() => pad(!open)}
          style={{ fontSize: Math.min(12, 118 / (input.length + 4)) + "cqw" }}
        >
          <AnimatedAmount
            value={
              state.activeCurrency === "RON" ? input.replace(".", ",") : input
            }
            cursor={open}
            placeholder
          />
          <span>{state.accounts[state.activeCurrency].symbol}</span>
        </button>
        <button className="reference-method" onClick={() => show("choose")}>
          {current ? (
            <>
              <CardPreview card={current} /> ··{current.last4} ·{" "}
              {state.activeCurrency}
            </>
          ) : (
            "No active cards"
          )}{" "}
          <ChevronDown />
        </button>
        <div className="reference-arrival">
          <p>{error || "Demo · No money will move"}</p>
          <button
            className="reference-pay"
            disabled={!current || !amount || amount > 999999999}
            onClick={() => (operator ? calculate("=") : show("review"))}
          >
            {operator ? "Calculate" : "Review top-up"}
          </button>
        </div>
      </div>
      <div
        className="reference-keypad"
        ref={(el) => {
          if (el) el.inert = !!picker || !open;
        }}
      >
        <div className="reference-operators">
          {["+", "−", "×", "÷", "="].map((op) => (
            <button
              key={op}
              aria-label={`Calculate ${op}`}
              onClick={() => calculate(op)}
              className={operator === op ? "active" : ""}
            >
              {op}
            </button>
          ))}
        </div>
        <div className="reference-digits">
          {[
            "1",
            "2",
            "3",
            "4",
            "5",
            "6",
            "7",
            "8",
            "9",
            ".",
            "0",
            "delete",
          ].map((value) => (
            <motion.button
              whileTap={{ scale: 0.9 }}
              aria-label={
                value === "delete"
                  ? "Delete digit"
                  : value === "."
                    ? "Decimal point"
                    : value
              }
              key={value}
              onClick={() =>
                value === "delete"
                  ? setInput(input.length > 1 ? input.slice(0, -1) : "0")
                  : digit(value)
              }
            >
              {value === "delete" ? <Delete /> : value === "." ? "," : value}
            </motion.button>
          ))}
        </div>
      </div>
      <AnimatePresence>
        {picker && (
          <FundingPicker
            review={picker === "review"}
            amount={formatCurrencyAmount(amount, state.activeCurrency)}
            close={() => show(null)}
            confirm={(id) => {
              if (picker === "review") {
                const failure = state.addMoney(
                  amount,
                  state.activeCurrency,
                  "Demo card",
                  id,
                );
                if (failure) setError(failure);
                else transition.close();
              }
              show(null);
            }}
          />
        )}
      </AnimatePresence>
    </motion.section>
  );
}

function FundingPicker({
  review,
  amount,
  close,
  confirm,
}: {
  review: boolean;
  amount: string;
  close: () => void;
  confirm: (id: string) => void;
}) {
  const { cards, topUpCardId, setTopUpCard } = useRevolutStore();
  const available = cards.filter(
    (c) => !c.archived && !c.isFrozen && c.onlineEnabled !== false,
  );
  const center = Math.max(
    0,
    available.findIndex((c) => c.id === topUpCardId),
  );
  const [large, enlarge] = useState(false),
    [version, restart] = useState(0);
  const dragging = useRef(false);
  const start = useRef<number | null>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const timer = setTimeout(
      () => {
        if (!dragging.current) enlarge(true);
      },
      reduced ? 0 : 470,
    );
    return () => clearTimeout(timer);
  }, [version, reduced]);
  const choose = (index: number) => {
    dragging.current = false;
    if (available.length)
      setTopUpCard(available[(index + available.length) % available.length].id);
    enlarge(false);
    restart((v) => v + 1);
  };
  const offset = useRef(0);
  return (
    <motion.div
      className="funding-layer"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, pointerEvents: "none" }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <motion.section
        role="dialog"
        aria-modal="true"
        aria-label="Funding source"
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", stiffness: 340, damping: 36 }}
      >
        <button
          className="reference-back"
          aria-label="Close picker"
          onClick={close}
        >
          <X />
        </button>
        <p>Demo top-up</p>
        <h2>{amount}</h2>
        <div
          className="funding-stack"
          data-settled={large}
          onPointerDown={(e) => {
            if (!e.isPrimary) return;
            start.current = e.clientX;
            offset.current = 0;
          }}
          onPointerMove={(e) => {
            if (start.current === null || !e.isPrimary) return;
            offset.current = e.clientX - start.current;
            if (Math.abs(offset.current) > 6) {
              dragging.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              enlarge(false);
              e.currentTarget.style.setProperty(
                "--dx",
                Math.max(-68, Math.min(68, offset.current * 0.55)) + "px",
              );
            }
          }}
          onPointerUp={(e) => {
            if (start.current === null) return;
            start.current = null;
            e.currentTarget.style.removeProperty("--dx");
            if (e.currentTarget.hasPointerCapture(e.pointerId))
              choose(
                center +
                  (Math.abs(offset.current) > 28
                    ? -Math.sign(offset.current)
                    : 0),
              );
          }}
          onPointerCancel={(e) => {
            start.current = null;
            e.currentTarget.style.removeProperty("--dx");
            choose(center);
          }}
        >
          {available.map((card, i) => {
            const d = (i - center + available.length) % available.length;
            const side =
              d === 0
                ? 0
                : d === 1
                  ? 1
                  : d === available.length - 1
                    ? -1
                    : null;
            return side === null ? null : (
              <motion.button
                type="button"
                key={card.id}
                aria-label={"Choose " + card.last4}
                aria-pressed={!side}
                onClick={() => choose(i)}
                initial={false}
                style={{ zIndex: side ? 1 : 2 }}
                animate={{
                  x: side * (large ? 22 : 64) + "%",
                  scale: side ? 0.68 : large ? 1.25 : 1,
                  opacity: side && large ? 0 : 1,
                }}
                transition={{ type: "spring", stiffness: 340, damping: 32 }}
              >
                <CardPreview card={card} details />
              </motion.button>
            );
          })}
        </div>
        {available.length ? (
          <>
            <select
              aria-label="Top-up card"
              value={available[center].id}
              onChange={(e) =>
                choose(available.findIndex((c) => c.id === e.target.value))
              }
            >
              {cards
                .filter((c) => !c.archived)
                .map((c) => (
                  <option
                    key={c.id}
                    disabled={!available.includes(c)}
                    value={c.id}
                  >
                    {c.name} ··{c.last4}
                    {c.isFrozen
                      ? " · Frozen"
                      : c.onlineEnabled === false
                        ? " · Offline"
                        : ""}
                  </option>
                ))}
            </select>
            <p>Practice only · No real payment</p>
            <button
              className="reference-pay"
              onClick={() => confirm(available[center].id)}
            >
              {review ? "Add demo funds" : "Use this card"}
            </button>
          </>
        ) : (
          <p>Enable a card in Wallet first.</p>
        )}
      </motion.section>
    </motion.div>
  );
}
