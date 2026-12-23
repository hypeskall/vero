import type { Contact, Transaction, TransactionCategory } from "@/types";
import { transactionDate } from "@/utils/finance";

type Row = Record<string, unknown>;
function requireValid(value: unknown): asserts value {
  if (!value) throw new Error("Invalid profile");
}
function field(value: unknown, length = 80) {
  requireValid(
    typeof value === "string" && value.trim() && value.length <= length,
  );
  return value.trim();
}
function money(value: unknown) {
  requireValid(
    typeof value === "number" &&
      Number.isSafeInteger(value) &&
      Math.abs(value) <= 1e11,
  );
  return value / 100;
}
function when(day: unknown, time: unknown) {
  requireValid(typeof day === "string" && /^\d{4}-\d\d-\d\d$/.test(day));
  requireValid(
    typeof time === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(time),
  );
  const result = new Date(day + "T" + time);
  requireValid(
    Number.isFinite(result.getTime()) &&
      result.getDate() === Number(day.slice(-2)),
  );
  return result;
}

export function parseProfile(source: string) {
  const data = JSON.parse(source);
  requireValid(
    data?.format === "local-demo-v1" &&
      data.icons &&
      Array.isArray(data.contacts) &&
      data.contacts.length <= 100 &&
      Array.isArray(data.transactions) &&
      data.transactions.length <= 500,
  );
  const icons: Record<string, string> = {};
  for (const [key, value] of Object.entries(data.icons)) {
    requireValid(
      /^[a-z][a-z0-9]{0,20}$/.test(key) &&
        typeof value === "string" &&
        /^data:image\/png;base64,iVBORw0KGgo[a-zA-Z0-9+/]+=*$/.test(value),
    );
    icons[key] = value;
  }
  function image(key: unknown) {
    if (key === "") return undefined;
    requireValid(typeof key === "string" && Object.hasOwn(icons, key));
    return icons[key];
  }
  const contacts: Contact[] = data.contacts.map(
    (c: Row, i: number): Contact => {
      const date = when(c.day, "12:00");
      const amount = money(c.cents);
      const bank = field(c.bank);
      requireValid(["rev", "salt", "bt"].includes(bank) && amount !== 0);
      return {
        id: "local-contact-" + i,
        name: field(c.name),
        initials: field(c.initials, 4),
        phone: "",
        iban: "RO00 DEMO 0000 0000 0000 0000",
        unread: c.unread === 1 ? 1 : 0,
        avatarColor: "#ffffff1b",
        avatarUrl: image(c.image),
        badgeUrl: image(bank),
        badge: bank === "salt" ? "Salt" : bank === "bt" ? "BT" : undefined,
        transfers: [
          {
            id: "local-preview-" + i,
            amount: Math.abs(amount),
            currency: "RON",
            isSender: amount < 0,
            dateLabel: date.toLocaleDateString("en-GB", {
              day: "numeric",
              month: "short",
            }),
            timeLabel: "",
            status: "completed",
            rawDate: date.getTime(),
          },
        ],
      };
    },
  );

  const transactions: Transaction[] = data.transactions.map(
    (t: Row, i: number): Transaction => {
      const category = field(t.category) as TransactionCategory;
      requireValid(
        [
          "Groceries",
          "Tech",
          "Entertainment",
          "Transport",
          "Transfers",
          "Restaurants",
          "General",
          "Shopping",
          "Verification",
        ].includes(category),
      );
      const title = field(t.title);
      const amount = money(t.cents);
      const timestamp = field(t.time);
      const rawDate = when(t.day, timestamp).getTime();
      const bank = category === "Transfers";
      requireValid((amount === 0) === (category === "Verification"));
      return {
        id: "local-item-" + i,
        title,
        amount,
        timestamp,
        rawDate,
        category,
        currency: "RON",
        date: transactionDate(rawDate),
        isIncoming: amount > 0,
        brand: bank ? "Contact" : title,
        status: "completed",
        iconUrl: image(t.image),
        subtitle: bank
          ? "Bank transfer"
          : category === "Verification"
            ? "Card verification"
            : amount > 0
              ? "Credit"
              : "Card payment",
        note: t.note ? field(t.note) : undefined,
      };
    },
  );
  const balance = money(data.balance);
  requireValid(balance >= 0);
  return {
    profileName: field(data.profile),
    localProfile: { photo: image("portrait"), tag: field(data.tag, 40) },
    contacts,
    transactions: transactions.sort((a, b) => b.rawDate - a.rawDate),
    balance,
  };
}
