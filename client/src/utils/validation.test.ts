import { expect, it } from "vitest";
import { emailProblem, passwordProblem } from "./validation";

it("accepts good values and explains the bad ones", () => {
  expect(emailProblem(" name@site.com ")).toBe("");
  expect(emailProblem("name@site")).toContain("incomplete");
  expect(emailProblem(" ")).toBe("Enter your email.");
  expect(passwordProblem("12345678", "Empty")).toBe("");
  expect(passwordProblem("123", "Empty")).toBe("Too short: 3 of 8 characters.");
  expect(passwordProblem("", "Empty")).toBe("Empty");
});
