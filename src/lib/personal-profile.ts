import { z } from "zod";

const optionalWebUrl = z.string().trim().max(2048, "URL is too long.").refine((value) => {
  if (!value) return true;
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) && Boolean(url.hostname) && !url.username && !url.password;
  } catch {
    return false;
  }
}, "Enter a valid http:// or https:// URL.");

export const personalProfileSchema = z.object({
  full_name: z.string().trim().min(1, "Enter your name.").max(120, "Use 120 characters or fewer.").refine((value) => /\p{L}/u.test(value) && !/[\u0000-\u001f\u007f]/.test(value), "Enter a valid name."),
  phone: z.string().trim().max(40, "Use 40 characters or fewer."),
  location: z.string().trim().max(200, "Use 200 characters or fewer."),
  linkedin_url: optionalWebUrl.refine((value) => {
    if (!value) return true;
    try {
      const host = new URL(value).hostname.toLowerCase();
      return host === "linkedin.com" || host.endsWith(".linkedin.com");
    } catch { return false; }
  }, "Use a linkedin.com URL."),
  portfolio_url: optionalWebUrl,
});

export type PersonalProfileValues = z.infer<typeof personalProfileSchema>;