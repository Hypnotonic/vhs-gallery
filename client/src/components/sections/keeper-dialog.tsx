"use client";

import { useQueryClient } from "@tanstack/react-query";
import { HardDrive, Server } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { ApiError, explain } from "@/api/fetcher";
import {
  accountChooseKeeper,
  authLogout,
  getAccountFindQueryKey,
  useAccountFind,
} from "@/api/generated/endpoints";
import type { Keeper } from "@/api/generated/model";
import { Dialog } from "@/components/ui/dialog";
import { askToStay, canKeepFiles } from "@/utils/device";
import { size } from "@/utils/format";

/** Asks a new member where the files will be. Nothing goes on before that. */
export function KeeperDialog() {
  const { data: account } = useAccountFind();
  // Some browsers close a dialog on the second Esc, so it opens again
  const [round, setRound] = useState(0);
  if (!account || account.keeper) return null;
  return (
    <Question
      key={round}
      limit={account.limit}
      onClose={() => setRound(round + 1)}
    />
  );
}

function Question({ limit, onClose }: { limit: number; onClose: () => void }) {
  const client = useQueryClient();
  const [keeper, setKeeper] = useState<Keeper>();
  const [able, setAble] = useState(true);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState("");

  useEffect(() => {
    void canKeepFiles().then(setAble);
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!keeper) return setProblem("Pick one of the two.");
    if (saving) return;
    setSaving(true);
    try {
      if (keeper === "Device") await askToStay();
      const account = await accountChooseKeeper({ keeper });
      client.setQueryData(getAccountFindQueryKey(), account);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        // Chosen a moment ago in another window
        await client.invalidateQueries({ queryKey: getAccountFindQueryKey() });
      }
      setProblem(explain(error));
      setSaving(false);
    }
  }

  const option = (value: Keeper, title: string, points: string[]) => (
    <label>
      <input
        type="radio"
        name="keeper"
        value={value}
        checked={keeper === value}
        disabled={value === "Device" && !able}
        onChange={() => {
          setKeeper(value);
          setProblem("");
        }}
      />
      <span>
        {value === "Server" ? <Server /> : <HardDrive />}
        <b>{title}</b>
        <span className="points">
          {points.map((point) => (
            <span key={point}>{point}</span>
          ))}
        </span>
      </span>
    </label>
  );

  return (
    <Dialog
      className="keeper"
      labelledBy="keeper-title"
      onClose={onClose}
      onInterrupt={() => {}}
    >
      <form noValidate onSubmit={submit}>
        <h2 id="keeper-title">Where do your tapes live?</h2>
        <p>Photos and music, up to {size(limit)}. You choose only once.</p>
        <fieldset>
          <legend className="sr">Where to keep photos and music</legend>
          {option("Server", "On our server", [
            "Your shelf opens on every phone and computer.",
            "A lost or broken device takes nothing with it.",
          ])}
          {option("Device", "On this device", [
            able
              ? "Files stay in this browser and are never uploaded. We store only names, dates and order."
              : "Not available: this browser doesn’t keep files. A private window may be the reason.",
            "Other devices show labels without photos. Clearing the browser’s data erases the files, and we can’t bring them back.",
          ])}
        </fieldset>
        {problem && (
          <p className="problem" role="alert">
            {problem}
          </p>
        )}
        <div className="actions">
          <button className="btn" disabled={saving}>
            {keeper === "Device"
              ? "Keep them on this device"
              : keeper === "Server"
                ? "Keep them on the server"
                : "Choose"}
          </button>
          <button
            className="cancel"
            type="button"
            onClick={() =>
              void authLogout()
                .then(() => location.replace("/"))
                .catch((error: unknown) => setProblem(explain(error)))
            }
          >
            Log out
          </button>
        </div>
      </form>
    </Dialog>
  );
}
