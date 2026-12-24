export type Mode = "register" | "login" | "forgot" | "reset";

interface Copy {
  heading: string;
  lead: string;
  button: string;
  glow: string;
  /** Written on the cassette instead of the name. */
  owner?: string;
  aside?: { text: string; href: "/login" | "/forgot" };
  /** On the screen of the deck when all went well. */
  screen?: string;
  done: (name: string) => string;
  doneText: (email: string) => string;
}

const BACK = { text: "Back to log in", href: "/login" } as const;
const rewinding = () => "Rewinding to your shelf…";

export const MODES: Record<Mode, Copy> = {
  register: {
    heading: "Label your first tape.",
    lead: "One account, one shelf. Your photos stay yours.",
    button: "Create account",
    glow: "#F0954D",
    done: (name) => `You’re in, ${name}.`,
    doneText: rewinding,
  },
  login: {
    heading: "Pick up where you paused.",
    lead: "Your shelf is just as you left it.",
    button: "Log in",
    glow: "#4FA7A2",
    owner: "Welcome back",
    aside: { text: "Forgot your password?", href: "/forgot" },
    done: () => "Welcome back.",
    doneText: rewinding,
  },
  forgot: {
    heading: "Lost the label?",
    lead: "Tell us your email and we’ll send a link for a new password.",
    button: "Send the link",
    glow: "#C99A5E",
    owner: "Whose tapes?",
    aside: BACK,
    screen: "SENT",
    done: () => "Check your mail.",
    doneText: (email) =>
      `If ${email} has an account, the link is on its way. Look in spam too.`,
  },
  reset: {
    heading: "Write a new label.",
    lead: "Choose a new password for your shelf.",
    button: "Save password",
    glow: "#C99A5E",
    owner: "New password",
    aside: BACK,
    screen: "SAVED",
    done: () => "New password saved.",
    doneText: () => "Log in with it now.",
  },
};
