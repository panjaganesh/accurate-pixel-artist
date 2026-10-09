import {
  Target,
  FileText,
  MessageCircle,
  Users,
  ClipboardCheck,
  KanbanSquare,
  type LucideIcon,
} from "lucide-react";

export type Feature = {
  slug: string;
  name: string;
  icon: LucideIcon;
  tagline: string;
  summary: string;
  points: { title: string; body: string }[];
  boundary?: string;
};

export const features: Feature[] = [
  {
    slug: "job-matching",
    name: "Job Matching",
    icon: Target,
    tagline: "See the roles that actually fit you.",
    summary:
      "CareerPilot compares your skills, experience, seniority and preferences with each posting and explains the fit — what matches, what's missing, and what's unknown.",
    points: [
      { title: "Explained scores", body: "Every 0–100 estimate shows matched skills, gaps and the reasoning behind it." },
      { title: "Hard vs. soft criteria", body: "Eligibility requirements are kept separate from nice-to-have preferences." },
      { title: "Honest about unknowns", body: "Missing salary or location data is shown as unknown, never guessed." },
    ],
    boundary: "A match score is an estimate of fit, not a probability of receiving an offer.",
  },
  {
    slug: "resume-ai",
    name: "Resume Studio",
    icon: FileText,
    tagline: "Tailor your resume without inventing anything.",
    summary:
      "Upload a PDF or DOCX, edit it in a structured editor, and create job-specific versions that highlight the experience you already have.",
    points: [
      { title: "Multiple versions", body: "Keep your original intact and save tailored copies for each role." },
      { title: "Review every change", body: "Suggested rewrites are shown side by side before you accept them." },
      { title: "Clean templates", body: "ATS-friendly layouts with PDF export and clear diagnostics." },
    ],
    boundary: "We never add employers, qualifications or metrics you didn't provide, and we don't guarantee an ATS pass.",
  },
  {
    slug: "copilot",
    name: "CareerGuide Copilot",
    icon: MessageCircle,
    tagline: "A career assistant that knows your context.",
    summary:
      "Ask CareerGuide to explain a match, compare jobs, prep interview questions or draft a networking note — using only the profile, resume and jobs you choose to share.",
    points: [
      { title: "Context you control", body: "Pick which profile, resume or job the conversation can see." },
      { title: "Saved conversations", body: "Rename, revisit and delete your chat history anytime." },
      { title: "You stay in charge", body: "CareerGuide drafts — it never sends messages or submits applications for you." },
    ],
  },
  {
    slug: "connections",
    name: "Connections",
    icon: Users,
    tagline: "Reach the right people with a thoughtful note.",
    summary:
      "Organize contacts at companies you're targeting, spot shared backgrounds, and draft outreach messages you can edit and copy.",
    points: [
      { title: "Filter by company and role", body: "Focus on the teams hiring for the jobs you want." },
      { title: "Editable drafts", body: "Personalized outreach you review, tweak and copy in one click." },
      { title: "Your data only", body: "Contacts come from what you enter or explicitly connect — no scraping." },
    ],
    boundary: "CareerPilot doesn't access private professional networks or send messages on your behalf.",
  },
  {
    slug: "application-assistant",
    name: "Application Assistant",
    icon: ClipboardCheck,
    tagline: "Walk into every application prepared.",
    summary:
      "A preparation workspace that brings together the job, your chosen resume, a cover letter, reusable answers and a profile checklist before you apply.",
    points: [
      { title: "Everything in one place", body: "Job, resume version and cover letter side by side." },
      { title: "Reusable answers", body: "Save responses to common questions and reuse them confidently." },
      { title: "You confirm submission", body: "We only mark a job Applied after you tell us you submitted it." },
    ],
    boundary: "A website can't autofill arbitrary external application forms; we're clear about what's supported.",
  },
];

export const trackerFeature = {
  name: "Application Tracking",
  icon: KanbanSquare,
  tagline: "Know where every application stands.",
  summary: "List and board views across eight stages, with interview dates, follow-up reminders and status history.",
};

export const workflow = [
  { step: "01", title: "Create your profile", body: "Roles, locations, salary and work-mode preferences." },
  { step: "02", title: "Add your resume", body: "Upload a file or enter details manually." },
  { step: "03", title: "Discover matches", body: "Explained fit scores across relevant listings." },
  { step: "04", title: "Prepare applications", body: "Tailored resume, cover letter and answers." },
  { step: "05", title: "Track progress", body: "Stages, interviews and reminders in one board." },
];

export const plans = [
  {
    name: "Free",
    price: "$0",
    period: "forever",
    blurb: "Everything you need to start a focused search.",
    features: ["Job discovery & filters", "Explained match scores", "Save jobs & track applications", "1 resume version", "Limited CareerGuide messages"],
    cta: "Get started",
  },
  {
    name: "Pro",
    price: "$19",
    period: "per month",
    blurb: "For active searches that need tailoring at scale.",
    features: ["Everything in Free", "Unlimited resume versions", "Job-specific tailoring", "Cover-letter drafting", "Expanded CareerGuide usage", "Job alerts by email"],
    cta: "Start with Pro",
    highlighted: true,
  },
  {
    name: "Teams",
    price: "Custom",
    period: "",
    blurb: "For bootcamps, career centers and outplacement.",
    features: ["Everything in Pro", "Cohort dashboards", "Admin & reporting", "Priority support"],
    cta: "Contact us",
  },
];

export const faqs = [
  { q: "Is CareerPilot free to use?", a: "Yes. The Free plan includes job discovery, explained matching and application tracking. Pro adds unlimited tailoring and expanded assistant usage." },
  { q: "How is the match score calculated?", a: "We compare skills, experience, seniority, role and industry preferences, location, work mode and salary (when the job lists one). When no AI provider is enabled we use a documented rule-based method and label it that way." },
  { q: "Does a high match mean I'll get the job?", a: "No. The score estimates how well a posting fits your profile. It is not a probability of an interview or offer." },
  { q: "Will CareerPilot invent experience on my resume?", a: "Never. Tailoring only rephrases and reorders facts you've provided, and you review every change before it's saved." },
  { q: "Can CareerPilot submit applications for me?", a: "No. We help you prepare, then you apply on the employer's site. A job is only marked Applied after you confirm it." },
  { q: "Who can see my resume?", a: "Only you. Resume files are stored privately and are never shared with employers or other users." },
];

export const testimonials = [
  { name: "Priya, product designer", quote: "Seeing why a role matched — and what was missing — saved me from applying blindly." },
  { name: "Marcus, data analyst", quote: "The tracker finally replaced my spreadsheet. Follow-up reminders are a lifesaver." },
  { name: "Elena, software engineer", quote: "I liked that tailoring never added things I hadn't done. It just told my story better." },
];

export type Post = { slug: string; title: string; excerpt: string; date: string; readTime: string; body: string[] };

export const posts: Post[] = [
  {
    slug: "reading-a-job-description",
    title: "How to read a job description like a recruiter",
    excerpt: "Separate true requirements from wish lists and decide faster where to apply.",
    date: "2026-09-18",
    readTime: "5 min",
    body: [
      "Most postings mix hard requirements with aspirational ones. Start by finding the few qualifications that appear in both the summary and the requirements list — those are usually the real filters.",
      "Next, look at the responsibilities. If you've done roughly 60–70% of them, the role is often worth a tailored application.",
      "Finally, note anything that's unclear — salary, location policy, sponsorship — and treat it as unknown rather than assuming.",
    ],
  },
  {
    slug: "tailoring-without-exaggerating",
    title: "Tailoring your resume without exaggerating",
    excerpt: "Mirror the language of the role while staying completely truthful.",
    date: "2026-09-02",
    readTime: "4 min",
    body: [
      "Tailoring is about emphasis, not invention. Reorder bullets so the most relevant work appears first.",
      "Use the posting's vocabulary where it genuinely describes what you did — if they say 'stakeholder management' and you ran cross-team reviews, say so.",
      "Keep metrics honest. If you don't have a number, describe scope instead: team size, audience, frequency.",
    ],
  },
  {
    slug: "a-weekly-job-search-rhythm",
    title: "A weekly rhythm for a calmer job search",
    excerpt: "A simple cadence for discovery, applications, networking and rest.",
    date: "2026-08-20",
    readTime: "6 min",
    body: [
      "Batch discovery into two focused sessions a week instead of refreshing listings daily.",
      "Reserve one block for tailored applications and another for outreach to people at target companies.",
      "End the week by reviewing your tracker: follow up where it's been a week, and close out roles that have gone quiet.",
    ],
  },
];
