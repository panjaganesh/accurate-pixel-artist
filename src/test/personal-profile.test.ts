import { describe, expect, it } from "vitest";
import { personalProfileSchema } from "@/lib/personal-profile";

const valid = { full_name: "Ganesh Panja", phone: "", location: "", linkedin_url: "", portfolio_url: "" };
describe("Personal profile validation", () => {
  it("trims fields and permits optional empty contact details", () => {
    expect(personalProfileSchema.parse({ ...valid, full_name: "  Ganesh Panja  " }).full_name).toBe(valid.full_name);
  });
  it("supports international names", () => {
    expect(personalProfileSchema.safeParse({ ...valid, full_name: "李明" }).success).toBe(true);
  });
  it.each(["", "   ", "12345", "A\nB"])("rejects an invalid name %j", (full_name) => {
    expect(personalProfileSchema.safeParse({ ...valid, full_name }).success).toBe(false);
  });
  it.each(["javascript:alert(1)", "not-a-url", "ftp://example.com", "https://user:pass@example.com"])("rejects unsafe or invalid URLs %j", (portfolio_url) => {
    expect(personalProfileSchema.safeParse({ ...valid, portfolio_url }).success).toBe(false);
  });
  it("requires a real LinkedIn hostname", () => {
    expect(personalProfileSchema.safeParse({ ...valid, linkedin_url: "https://linkedin.com.evil.example/me" }).success).toBe(false);
    expect(personalProfileSchema.safeParse({ ...valid, linkedin_url: "https://www.linkedin.com/in/me", portfolio_url: "https://example.com" }).success).toBe(true);
  });
});