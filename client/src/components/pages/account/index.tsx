"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ApiError, explain, isLoggedOut } from "@/api/fetcher";
import {
  accountChangePassword,
  accountRemove,
  accountUpdate,
  authLogout,
  getAccountFindQueryKey,
  useAccountFind,
} from "@/api/generated/endpoints";
import type { AccountDto, Look } from "@/api/generated/model";
import { Dialog } from "@/components/ui/dialog";
import { Choice, Field } from "@/components/ui/field";
import { useOnHide } from "@/hooks/use-on-hide";
import { notify } from "@/stores/toast";
import { LOOKS } from "@/utils/tapes";
import { emailProblem, passwordProblem } from "@/utils/validation";

export default function Account() {
  const { data: account, error } = useAccountFind({
    // The space left changes with every photo
    query: { refetchOnMount: "always" },
  });
  const [erasing, setErasing] = useState(false);
  useOnHide(() => setErasing(false));
  if (error && !account && !isLoggedOut(error)) throw error;

  return (
    <main className="account">
      <div className="glow" />
      <div className="wrap">
        <h1>Account</h1>
        {account && (
          <div className="cols">
            <div className="insert">
              <LabelForm account={account} />
              <PasswordForm />
              <LookForm account={account} />
            </div>
            <div className="side">
              <Space account={account} />
              <div className="out">
                <button className="line" type="button" onClick={logOut}>
                  Log out
                </button>
                <button
                  className="plain"
                  type="button"
                  onClick={() => setErasing(true)}
                >
                  Delete account
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
      {erasing && <EraseDialog onClose={() => setErasing(false)} />}
    </main>
  );
}

/** A full load of the start page also clears everything from memory. */
async function logOut() {
  try {
    await authLogout();
    location.replace("/");
  } catch (error) {
    notify(explain(error));
  }
}

function useSave() {
  const client = useQueryClient();
  return async (change: Parameters<typeof accountUpdate>[0]) =>
    client.setQueryData(getAccountFindQueryKey(), await accountUpdate(change));
}

/** "Saved." for a few seconds, or what went wrong. */
function useStatus() {
  const [status, setStatus] = useState({ text: "", bad: false });
  useEffect(() => {
    if (!status.text || status.bad) return;
    const timer = setTimeout(() => setStatus({ text: "", bad: false }), 4000);
    return () => clearTimeout(timer);
  }, [status]);
  return {
    node: (
      <span className={status.bad ? "bad" : "saved"} role="status">
        {status.text}
      </span>
    ),
    clear: () => setStatus({ text: "", bad: false }),
    done: (text: string) => setStatus({ text, bad: false }),
    fail: (error: unknown) => setStatus({ text: explain(error), bad: true }),
  };
}

/** Puts the cursor on the first line with a mistake. */
const focusWrong = (form: HTMLFormElement) =>
  requestAnimationFrame(() =>
    form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
  );

function LabelForm({ account }: { account: AccountDto }) {
  const save = useSave();
  const status = useStatus();
  const [name, setName] = useState(account.name);
  const [email, setEmail] = useState(account.email);
  const [errors, setErrors] = useState({ name: "", email: "" });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const found = {
      name: name.trim() ? "" : "Enter a name for the label.",
      email: emailProblem(email),
    };
    setErrors(found);
    status.clear();
    if (found.name || found.email) return focusWrong(form);
    try {
      await save({ name: name.trim(), email: email.trim() });
      status.done("Saved.");
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setErrors({ name: "", email: error.message });
        focusWrong(form);
      } else {
        status.fail(error);
      }
    }
  }

  return (
    <form noValidate onSubmit={submit}>
      <h2>Your label</h2>
      <Field
        label="Name"
        className="handwritten"
        maxLength={40}
        autoComplete="name"
        value={name}
        error={errors.name}
        onChange={(event) => {
          setName(event.target.value);
          setErrors({ ...errors, name: "" });
        }}
      />
      <Field
        label="Email"
        type="email"
        autoComplete="email"
        value={email}
        error={errors.email}
        onChange={(event) => {
          setEmail(event.target.value);
          setErrors({ ...errors, email: "" });
        }}
      />
      <div className="foot">
        <button className="btn">Save</button>
        {status.node}
      </div>
    </form>
  );
}

const NO_PASSWORDS = { current: "", password: "" };

function PasswordForm() {
  const status = useStatus();
  const [values, setValues] = useState(NO_PASSWORDS);
  const [errors, setErrors] = useState(NO_PASSWORDS);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const found = {
      current: values.current ? "" : "Enter your current password.",
      password: passwordProblem(values.password, "Enter a new password."),
    };
    setErrors(found);
    status.clear();
    if (found.current || found.password) return focusWrong(form);
    try {
      await accountChangePassword(values);
      setValues(NO_PASSWORDS);
      status.done("Password changed.");
    } catch (error) {
      if (error instanceof ApiError && error.status === 403) {
        setErrors({ current: error.message, password: "" });
        focusWrong(form);
      } else {
        status.fail(error);
      }
    }
  }
  const input = (name: keyof typeof NO_PASSWORDS) => ({
    type: "password",
    value: values[name],
    error: errors[name],
    onChange: (event: { target: HTMLInputElement }) => {
      setValues({ ...values, [name]: event.target.value });
      setErrors({ ...errors, [name]: "" });
    },
  });

  return (
    <form noValidate onSubmit={submit}>
      <h2>Password</h2>
      <Field
        label="Current password"
        autoComplete="current-password"
        {...input("current")}
      />
      <Field
        label="New password"
        autoComplete="new-password"
        hint="At least 8 characters."
        {...input("password")}
      />
      <div className="foot">
        <button className="btn">Change password</button>
        {status.node}
      </div>
    </form>
  );
}

function LookForm({ account }: { account: AccountDto }) {
  const save = useSave();
  const status = useStatus();
  const [look, setLook] = useState<Look>(account.look);

  async function change(next: Look) {
    setLook(next);
    try {
      await save({ look: next });
      status.done("Saved.");
    } catch (error) {
      setLook(account.look);
      status.fail(error);
    }
  }

  return (
    <form onSubmit={(event) => event.preventDefault()}>
      <h2>New photos</h2>
      <Choice
        legend="Look to start with"
        name="look"
        options={Object.entries(LOOKS).map(([value, text]) => ({
          value: value as Look,
          text,
        }))}
        value={look}
        onChange={(next) => void change(next)}
      >
        <p className="hint">
          You can still change it for each upload. The original photo is always
          kept.
        </p>
      </Choice>
      {status.node}
    </form>
  );
}

const GB = 1024 ** 3;
/** 1.25 GB → "1.3 GB", 5 MB → "5 MB" */
const size = (bytes: number) =>
  bytes >= GB / 10 || bytes === 0
    ? `${Number((bytes / GB).toFixed(1))} GB`
    : `${Math.max(1, Math.round(bytes / 1024 ** 2))} MB`;

/** The free space as a cassette: photos fill the right reel. */
function Space({ account }: { account: AccountDto }) {
  const { used, limit, name } = account;
  const part = Math.min(1, used / limit);
  const wound = (share: number) => `${30 + 75 * Math.sqrt(share)}%`;
  return (
    <>
      <h2>Tape left</h2>
      <p>
        {size(Math.max(0, limit - used))} free. That is what the left reel
        shows; your photos are on the right one.
      </p>
      <div
        className="tape"
        role="img"
        aria-label={`${size(used)} of ${size(limit)} used`}
        style={{ "--c": "var(--orange)" }}
      >
        <span className="sticker">
          <b>{name}’s tapes</b>
          <span>
            <span>{size(used)} used</span>
            <span>of {size(limit)}</span>
          </span>
        </span>
        <span className="window">
          <span
            className="wound"
            style={{ left: "17%", height: wound(1 - part) }}
          />
          <span
            className="wound"
            style={{ left: "83%", height: wound(part) }}
          />
          <span className="reel" />
          <span className="reel" />
        </span>
      </div>
      <div className="plank" />
    </>
  );
}

function EraseDialog({ onClose }: { onClose: () => void }) {
  const [word, setWord] = useState("");
  const [problem, setProblem] = useState("");
  const [erasing, setErasing] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => form.current?.querySelector("input")?.focus(), []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (word.trim().toUpperCase() !== "ERASE") {
      setProblem("Type the word ERASE.");
      focusWrong(event.currentTarget);
      return;
    }
    setErasing(true);
    try {
      await accountRemove();
      location.replace("/");
    } catch (error) {
      setProblem(explain(error));
      setErasing(false);
    }
  }

  return (
    <Dialog className="erase" labelledBy="erase-title" onClose={onClose}>
      <form noValidate ref={form} onSubmit={submit}>
        <h2 id="erase-title">Erase every tape?</h2>
        <p>
          This deletes your account, all tapes and all photos. It can’t be
          undone.
        </p>
        <Field
          label="Type ERASE to confirm"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          value={word}
          error={problem}
          onChange={(event) => {
            setWord(event.target.value);
            setProblem("");
          }}
        />
        <div className="actions">
          <button className="btn" disabled={erasing}>
            Delete account
          </button>
          <button className="cancel" type="button" onClick={onClose}>
            Keep my tapes
          </button>
        </div>
      </form>
    </Dialog>
  );
}
