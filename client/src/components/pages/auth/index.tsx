"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import { explain } from "@/api/fetcher";
import {
  authForgot,
  authLogin,
  authRegister,
  authReset,
  useAuthSession,
} from "@/api/generated/endpoints";
import { pathAfterLogin } from "@/utils/routes";
import { emailProblem, passwordProblem } from "@/utils/validation";
import { Deck, type DeckState } from "./deck";
import { MODES, type Mode } from "./modes";

type FieldName = "name" | "email" | "password";
const FIELDS: Record<Mode, FieldName[]> = {
  register: ["name", "email", "password"],
  login: ["email", "password"],
  forgot: ["email"],
  reset: ["password"],
};
const EMPTY = { name: "", email: "", password: "" };
/**
 * To the page that was asked for. A full load, because pages prepared for a
 * guest lead back here; it replaces this one, so Back does not return to it.
 */
const goIn = () => location.replace(pathAfterLogin(location.search));
const never = () => () => {};

export default function Auth() {
  const pathname = usePathname();
  const mode = (
    pathname.slice(1) in MODES ? pathname.slice(1) : "login"
  ) as Mode;
  const copy = MODES[mode];
  const router = useRouter();
  const client = useQueryClient();

  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<Partial<typeof EMPTY>>({});
  const [formError, setFormError] = useState("");
  const [state, setState] = useState<DeckState>("idle");
  const [done, setDone] = useState(false);
  const [visible, setVisible] = useState(false);
  const doneRef = useRef<HTMLDivElement>(null);
  const busy = state === "loading";
  // The page is prepared in advance, so the year comes from the browser
  const year = useSyncExternalStore(
    never,
    () => String(new Date().getFullYear()),
    () => "",
  );

  // Another page of the same form: what is typed stays, the complaints go
  const [shownMode, setShownMode] = useState(mode);
  if (mode !== shownMode) {
    setShownMode(mode);
    setErrors({});
    setFormError("");
    setState("idle");
    setDone(false);
  }

  // Those who are logged in already go straight in
  const entering = mode === "login" || mode === "register";
  const { data: session } = useAuthSession({
    query: { enabled: entering && !done && !busy, retry: false },
  });
  useEffect(() => {
    if (session?.loggedIn && entering && !done && !busy) goIn();
  }, [session, entering, done, busy]);

  useEffect(() => {
    if (!done) return;
    doneRef.current?.focus();
    if (!entering) return;
    const timer = setTimeout(goIn, 1500);
    return () => clearTimeout(timer);
  }, [done, entering]);

  function check() {
    const found: Partial<typeof EMPTY> = {};
    if (!values.name.trim()) found.name = "Enter a name for the label.";
    found.email = emailProblem(values.email);
    found.password =
      mode === "login"
        ? values.password
          ? ""
          : "Enter your password."
        : passwordProblem(values.password, "Enter your password.");
    return Object.fromEntries(
      FIELDS[mode].filter((name) => found[name]).map((n) => [n, found[n]]),
    ) as Partial<typeof EMPTY>;
  }

  function send() {
    const { password } = values;
    const email = values.email.trim();
    switch (mode) {
      case "register":
        return authRegister({ name: values.name.trim(), email, password });
      case "login":
        return authLogin({ email, password });
      case "forgot":
        return authForgot({ email });
      case "reset": {
        const token = new URLSearchParams(location.search).get("token") ?? "";
        return authReset({ token, password });
      }
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setFormError("");
    const found = check();
    setErrors(found);
    const first = FIELDS[mode].find((name) => found[name]);
    if (first) {
      setState("error");
      event.currentTarget.querySelector<HTMLElement>(`#${first}`)?.focus();
      return;
    }
    setState("loading");
    try {
      await send();
      // Nothing of another account may stay in memory
      client.clear();
      setValues({ ...values, password: "" });
      setState("play");
      setDone(true);
    } catch (error) {
      setState("error");
      setFormError(explain(error));
    }
  }

  const input = (name: FieldName) => ({
    id: name,
    name,
    value: values[name],
    "aria-invalid": !!errors[name],
    "aria-describedby": `${name}-note`,
    onChange: (event: { target: HTMLInputElement }) => {
      setValues({ ...values, [name]: event.target.value });
      setErrors({ ...errors, [name]: undefined });
      if (state === "error") setState("idle");
    },
  });
  const note = (name: FieldName, hint?: string) => {
    const text = errors[name] || hint;
    return (
      text && (
        <p className={errors[name] ? "note bad" : "note"} id={`${name}-note`}>
          {text}
        </p>
      )
    );
  };
  const name = values.name.trim();

  return (
    <main style={{ "--glow": copy.glow }}>
      <div className="glow" />
      <div className="wrap cols">
        <div className="insert">
          {entering && !done && (
            <div className="modes">
              {(["register", "login"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={item === mode}
                  disabled={busy}
                  onClick={() => router.replace(`/${item}${location.search}`)}
                >
                  {MODES[item].button}
                </button>
              ))}
            </div>
          )}
          <div className="body">
            {done ? (
              <div className="done" tabIndex={-1} ref={doneRef}>
                <h1>{copy.done(name)}</h1>
                <p className="lead">{copy.doneText(values.email.trim())}</p>
                {!entering && (
                  <p className="aside">
                    <Link href="/login">Back to log in</Link>
                  </p>
                )}
              </div>
            ) : (
              // method="post" keeps the password out of the address bar even
              // before the scripts are loaded
              <form method="post" noValidate onSubmit={submit}>
                <h1>{copy.heading}</h1>
                <p className="lead">{copy.lead}</p>
                {formError && (
                  <div className="form-error" role="alert">
                    {formError}
                  </div>
                )}
                {FIELDS[mode].includes("name") && (
                  <div className="field">
                    <label htmlFor="name">Name</label>
                    <input
                      {...input("name")}
                      autoComplete="name"
                      maxLength={40}
                    />
                    {note("name")}
                  </div>
                )}
                {FIELDS[mode].includes("email") && (
                  <div className="field">
                    <label htmlFor="email">Email</label>
                    <input
                      {...input("email")}
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      autoCapitalize="none"
                      spellCheck={false}
                    />
                    {note("email")}
                  </div>
                )}
                {FIELDS[mode].includes("password") && (
                  <div className="field">
                    <label htmlFor="password">
                      {mode === "reset" ? "New password" : "Password"}
                    </label>
                    <div className="pass">
                      <input
                        {...input("password")}
                        type={visible ? "text" : "password"}
                        autoComplete={
                          mode === "login" ? "current-password" : "new-password"
                        }
                      />
                      <button
                        type="button"
                        aria-label={visible ? "Hide password" : "Show password"}
                        onClick={() => setVisible(!visible)}
                      >
                        {visible ? "Hide" : "Show"}
                      </button>
                    </div>
                    {note(
                      "password",
                      mode === "login" ? undefined : "At least 8 characters.",
                    )}
                  </div>
                )}
                <button className="btn" disabled={busy}>
                  {busy ? "Loading the tape…" : copy.button}
                </button>
                {copy.aside && (
                  <p className="aside">
                    <Link href={copy.aside.href}>{copy.aside.text}</Link>
                  </p>
                )}
              </form>
            )}
          </div>
        </div>
        <Deck
          state={state}
          screen={state === "play" ? copy.screen : undefined}
          owner={copy.owner ?? (name ? `${name}’s tapes` : "Your name here")}
          blank={mode === "register" && !name}
          year={year}
        />
      </div>
    </main>
  );
}
