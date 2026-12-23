import { BankCard, Contact, Transaction } from "@/types";

const friends = [
  ["briana", "Bea Frost", "BF", "#6998ba", 12, false, "Wed", 2],
  ["darius", "Drew Grove", "DG", "#8053ff", 10, true, "Wed", 0],
  ["rares", "Robin Reed", "RR", "#ffac00", 1, true, "Tue", 0],
  ["andrei-durla", "Ari Dune", "AD", "#66918b", 46, true, "Tue", 0],
  ["angelica", "Avery Brook", "AB", "#c39c7b", 22.99, false, "Tue", 1],
  ["raisa", "Rin Snow", "RS", "#b86f85", 50, false, "7 Sep", 1],
  ["mihaela", "Mira Lake", "MI", "#2baef0", 6, false, "1 Sep", 0],
  ["luca", "Leo Birch", "LB", "#22bcc7", 20, false, "16 Aug", 0],
  ["diana", "Dani Tide", "DC", "#6897b9", 820, false, "4 Aug", 0],
] as const;

// Synthetic people and local-only history. Stable IDs preserve saved relationships.
export const presentationContacts: Contact[] = friends.map(
  ([id, name, initials, avatarColor, amount, isSender, dateLabel, unread]) => ({
    id: `c-${id}`,
    name,
    initials,
    avatarColor,
    phone: "",
    iban: "RO00 DEMO 0000 0000 0000 0000",
    unread,
    revtag:
      id === "briana"
        ? "bea.demo"
        : id === "rares"
          ? undefined
          : `${initials.toLowerCase()}-demo`,
    badge: id === "rares" ? "Salt" : undefined,
    transfers: [
      {
        id: `reference-${id}`,
        amount,
        currency: "RON",
        isSender,
        dateLabel,
        timeLabel: id === "rares" ? "15:15" : "21:08",
        status: "completed",
        note: isSender ? "Sent from Revolut" : undefined,
        rawDate: Date.UTC(2026, 8, id === "rares" ? 29 : 30, 21, 8),
      },
    ],
  }),
);

const briana = presentationContacts.find(
  (contact) => contact.id === "c-briana",
)!;
briana.transfers.unshift(
  {
    id: "reference-briana-7",
    amount: 7,
    currency: "RON",
    isSender: false,
    dateLabel: "25 Sep",
    timeLabel: "11:14",
    status: "completed",
    rawDate: Date.UTC(2026, 8, 25, 11, 14),
  },
  {
    id: "reference-briana-10",
    amount: 10,
    currency: "RON",
    isSender: false,
    dateLabel: "26 Sep",
    timeLabel: "00:12",
    status: "completed",
    rawDate: Date.UTC(2026, 8, 26, 0, 12),
  },
);
briana.messages = [
  {
    id: "reference-message-1",
    text: "Coffee on Saturday?",
    isSender: true,
    dateLabel: "25 Sep",
    timeLabel: "11:19",
    rawDate: Date.UTC(2026, 8, 25, 11, 19),
  },
  {
    id: "reference-message-2",
    text: "Thanks!",
    isSender: false,
    dateLabel: "25 Sep",
    timeLabel: "11:25",
    rawDate: Date.UTC(2026, 8, 25, 11, 25),
  },
  {
    id: "reference-message-3",
    text: "See you there!",
    isSender: true,
    dateLabel: "25 Sep",
    timeLabel: "11:27",
    rawDate: Date.UTC(2026, 8, 25, 11, 27),
  },
];
presentationContacts
  .find((contact) => contact.id === "c-rares")!
  .transfers.unshift({
    id: "reference-rares-94",
    amount: 94,
    currency: "RON",
    isSender: true,
    dateLabel: "28 Sep",
    timeLabel: "08:18",
    status: "completed",
    note: "Sent from Revolut",
    rawDate: Date.UTC(2026, 8, 28, 8, 18),
  });

for (const [i, name] of Array.from(
  [
    "Ella Vale",
    "Ivy West",
    "River Park",
    "Theo Lane",
    "Alex North",
    "Lara Stone",
    "Oli Heath",
    "Nico Wren",
    "Nova Banks",
    "Skye Bay",
    "Ari Finch",
    "Sol Field",
  ].entries(),
)) {
  presentationContacts.push({
    id: "demo-" + i,
    name,
    initials: name
      .split(" ")
      .map((w) => w[0])
      .join(""),
    avatarColor: "hsl(" + i * 39 + " 32% 38%)",
    phone: "",
    iban: "RO00 DEMO 0000 0000 0000 0000",
    revtag: "sample" + i,
    transfers: [],
  });
}
const entries = [
  ["carrefour", "Carrefour", -18.35, "21:35", "Groceries"],
  ["briana", "Bea Frost", 12, "21:08", "Transfers"],
  ["chantia", "Chantia", -25.5, "21:08", "Shopping"],
  ["kfc", "Kfc", -21.4, "19:51", "Restaurants"],
  ["city-market", "City Market", -6.5, "19:08", "Groceries"],
  ["primaria", "City Parking", -4, "14:47", "General"],
  ["nufaru", "Corner Shop", -10, "10:55", "Groceries"],
  ["nufaru-small", "Corner Shop", -2.3, "10:54", "Groceries"],
] as const;
export const presentationTransactions: Transaction[] = entries.map(
  ([id, title, amount, timestamp, category]) => ({
    id: `reference-${id}`,
    title,
    amount,
    timestamp,
    category,
    currency: "RON",
    date: "Yesterday",
    location: ["carrefour", "kfc"].includes(id)
      ? "12 Example Plaza · Demo City"
      : undefined,
    subtitle: amount > 0 ? "Received from Bea" : "Card payment",
    ...(amount < 0 ? { cardId: "card-blood" } : {}),
    brand: amount > 0 ? "Contact" : title,
    isIncoming: amount > 0,
    status: "completed",
    rawDate:
      new Date().setHours(
        ...(timestamp.split(":").map(Number) as [number, number]),
        0,
        0,
      ) - 86400000,
    ...(amount > 0 ? { contactId: "c-briana", contactName: "Bea Frost" } : {}),
  }),
);

// Keep the initial account balance fixed. Analytics infers the opening
// balance from these sample movements, including across month boundaries.
for (const [i, days] of Array.from(
  [3, 5, 8, 11, 14, 17, 21, 24, 27, 32, 36].entries(),
)) {
  const seed = presentationTransactions[i % 3 === 1 ? 1 : i % 3 === 2 ? 3 : 0];
  const date = new Date(seed.rawDate);
  date.setDate(date.getDate() + 1 - days);
  presentationTransactions.push({
    ...seed,
    id: "sample-" + i,
    amount: seed.amount * (1 + (i % 3)),
    rawDate: date.getTime(),
    date: date.toLocaleDateString("en-GB"),
  });
}

const cardRows = [
  [
    "shopping-blue",
    "Online Shopping",
    "0791",
    "12/30",
    "neon_purple",
    "mastercard",
  ],
  ["disposable", "Disposable", "9942", "12/30", "platinum", "visa"],
  ["blood", "Online Shopping", "0177", "11/30", "blood_drip", "visa"],
  ["surge", "Surge", "0345", "01/31", "cyan_glow", "mastercard"],
  ["orange", "b", "2470", "01/31", "mclaren", "mastercard"],
  ["lavender", "Maria · Lavender", "0781", "10/30", "neon_purple", "mastercard"],
  ["shirt", "Shirt Sash", "9349", "01/31", "platinum", "visa"],
] as const;
export const presentationCards: BankCard[] = cardRows.map(
  ([id, name, last4, expiry, theme, scheme]) => ({
    id: `card-${id}`,
    name,
    last4,
    expiry,
    theme,
    scheme,
    type: id === "disposable" ? "disposable" : "virtual",
    fullNumber: `0000 0000 0000 ${last4}`,
    cvv: "000",
    isFrozen: id === "shirt",
    status: id === "shirt" ? "frozen" : "active",
  }),
);
