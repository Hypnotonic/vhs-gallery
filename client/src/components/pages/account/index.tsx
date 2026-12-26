"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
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
import { EraseDialog } from "@/components/sections/erase-dialog";
import { Choice, Field } from "@/components/ui/field";
import { eraseDevice } from "@/utils/device";
import { useOnHide } from "@/hooks/use-on-hide";
import { useStatus } from "@/hooks/use-status";
import { notify } from "@/stores/toast";
import { size } from "@/utils/format";
import { focusWrong } from "@/utils/forms";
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
      {erasing && (
        <EraseDialog
          title="Erase every tape?"
          text="This deletes your account, all tapes and all photos. It can’t be undone."
          keep="Keep my tapes"
          onErase={async () => {
            await accountRemove();
            if (account) await eraseDevice(account.id);
            location.replace("/");
          }}
          onClose={() => setErasing(false)}
        />
      )}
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

/** The free space as a cassette: photos fill the right reel. */
function Space({ account }: { account: AccountDto }) {
  const { used, limit, name, keeper } = account;
  const part = Math.min(1, used / limit);
  // A full reel still has some room in the window
  const wound = (share: number) => `${30 + 54 * Math.sqrt(share)}%`;
  return (
    <>
      <h2>Tape left</h2>
      <p>
        {size(Math.max(0, limit - used))} free. That is what the left reel
        shows; your photos are on the right one.
      </p>
      {keeper && (
        <p>
          {keeper === "Server"
            ? "Photos and music are kept on our server: open your shelf on any device."
            : "Photos and music are kept only in the browser where you added them. Clearing its data erases them, so save copies of what matters."}
        </p>
      )}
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
          <span className="reel" style={{ left: "17%" }} />
          <span className="reel" style={{ left: "83%" }} />
        </span>
      </div>
      <div className="plank" />
    </>
  );
}
