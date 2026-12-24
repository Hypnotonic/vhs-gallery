/** Each returns what is wrong, or an empty string. */
export function emailProblem(value: string) {
  const email = value.trim();
  if (!email) return "Enter your email.";
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ? ""
    : "This email looks incomplete. Example: name@site.com";
}

export function passwordProblem(value: string, whenEmpty: string) {
  if (!value) return whenEmpty;
  return value.length < 8 ? `Too short: ${value.length} of 8 characters.` : "";
}
