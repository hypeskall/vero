"use client";
import { useState } from "react";
import { parseProfile } from "@/utils/localProfile";
import {
  useRevolutStore,
  personalKey,
  modeKey,
  hasLocalProfile,
} from "@/store/useRevolutStore";
import { enabled, disable, activate } from "@/utils/deviceCheck";

export function DeviceSettings() {
  const [active, setActive] = useState(enabled);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  return (
    <section className="device-settings">
      <strong>Device verification</strong>
      <p>
        Use a passkey on this device when opening the demo. Your device may use
        Face ID, Touch ID or its passcode. This optional check does not encrypt
        browser data.
      </p>
      <button
        className="presentation-primary"
        disabled={busy}
        onClick={async () => {
          if (active) {
            disable();
            setActive(false);
            setMessage(
              "Check disabled. You can remove the passkey in your device settings.",
            );
            return;
          }
          setBusy(true);
          try {
            await activate();
            setActive(true);
            setMessage(
              "Enabled for this browser. Reopen this preview to try it.",
            );
          } catch {
            setMessage(
              "Setup cancelled or unavailable. Use a secure browser with passkey support.",
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        {active ? "Disable startup check" : "Set up demo passkey"}
      </button>
      {message && <p role="status">{message}</p>}
    </section>
  );
}

export function LocalProfile() {
  const [problem, setProblem] = useState("");
  const [ready, setReady] = useState<ReturnType<typeof parseProfile>>();
  const personal = useRevolutStore.persist.getOptions().name === personalKey;
  const saved = hasLocalProfile();
  function switchProfile(on: boolean) {
    try {
      localStorage.setItem(modeKey, on ? "yes" : "no");
      location.reload();
    } catch {
      setProblem("Browser storage unavailable.");
    }
  }
  function apply() {
    if (!ready) return;
    if (hasLocalProfile()) {
      setProblem(
        "An imported profile already exists. Switch profiles to open it.",
      );
      return;
    }
    const { balance, ...profile } = ready;
    const state = useRevolutStore.getState();
    try {
      localStorage.setItem(
        personalKey,
        JSON.stringify({
          version: useRevolutStore.persist.getOptions().version,
          state: {
            ...profile,
            activeCurrency: "RON",
            homeAccount: "personal",
            overview: null,
            accounts: Object.fromEntries(
              Object.entries(state.accounts).map(([code, account]) => [
                code,
                { ...account, balance: code === "RON" ? balance : 0 },
              ]),
            ),
            billsBalance: 0,
            jointBalance: 0,
            revPoints: 0,
            notificationsEnabled: false,
            lightPalette: state.lightPalette,
            frameMode: state.frameMode,
          },
        }),
      );
      switchProfile(true);
    } catch {
      setProblem("Could not save this profile. Check free browser storage.");
    }
  }
  return (
    <section className="device-settings">
      <strong>Local demo profile</strong>
      <p>
        Contacts and activity stay in this browser. The sample profile is kept
        separately. Anyone with access to this browser can see saved data.
      </p>
      {saved ? (
        <>
          <button
            className="presentation-primary"
            onClick={() => switchProfile(!personal)}
          >
            {personal ? "Switch to sample profile" : "Open imported profile"}
          </button>
          {!personal && (
            <button
              className="profile-detail-row"
              onClick={() => {
                if (
                  window.confirm(
                    "Remove the imported profile and all its local edits from this browser?",
                  )
                ) {
                  localStorage.removeItem(personalKey);
                  location.reload();
                }
              }}
            >
              Remove imported profile
            </button>
          )}
        </>
      ) : (
        <>
          <label>
            Choose local profile
            <input
              type="file"
              accept=".json,application/json"
              aria-label="Choose local profile"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                setReady(undefined);
                setProblem("");
                if (!file) return;
                try {
                  if (file.size > 1500000) throw new Error();
                  setReady(parseProfile(await file.text()));
                } catch {
                  setProblem("Select a valid demo profile under 1.5 MB.");
                }
              }}
            />
          </label>
          {ready && (
            <>
              <p>
                {ready.contacts.length} contacts · {ready.transactions.length}{" "}
                records
              </p>
              <button className="presentation-primary" onClick={apply}>
                Import on this device
              </button>
            </>
          )}
        </>
      )}
      {problem && <p role="alert">{problem}</p>}
    </section>
  );
}
