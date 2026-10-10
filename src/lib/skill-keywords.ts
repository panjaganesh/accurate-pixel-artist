// Client-safe keyword dictionary shared by job ingestion and resume matching.
// Keyword dictionary used to tag each listing with the skills mentioned in its description.
export const SKILL_KEYWORDS = [
  "JavaScript", "TypeScript", "React", "Vue", "Angular", "Node.js", "Next.js", "Python", "Django", "Flask", "Java", "Spring",
  "Kotlin", "Swift", "iOS", "Android", "Go", "Rust", "C++", "C#", ".NET", "PHP", "Laravel", "Ruby", "Rails", "Scala",
  "SQL", "PostgreSQL", "MySQL", "MongoDB", "Redis", "GraphQL", "REST", "AWS", "Azure", "GCP", "Docker", "Kubernetes",
  "Terraform", "CI/CD", "Linux", "Git", "HTML", "CSS", "Tailwind", "Figma", "Sketch", "UX", "UI", "Product Management",
  "Agile", "Scrum", "Jira", "Machine Learning", "Deep Learning", "NLP", "PyTorch", "TensorFlow", "Data Analysis",
  "Excel", "Tableau", "Power BI", "Spark", "Airflow", "ETL", "Salesforce", "HubSpot", "SEO", "SEM", "Google Ads",
  "Content Marketing", "Copywriting", "Social Media", "Customer Support", "Zendesk", "Sales", "B2B", "SaaS",
  "Account Management", "Recruiting", "Accounting", "Finance", "QA", "Testing", "Selenium", "Cypress", "Security",
  "DevOps", "SRE", "Blockchain", "Solidity", "Shopify", "WordPress", "Photoshop", "Illustrator", "Video Editing",
  "Project Management", "Communication", "Leadership", "Nursing", "Healthcare",
];

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const SKILL_RES = SKILL_KEYWORDS.map((k) => [k, new RegExp(`(^|[^a-z0-9+#.])${esc(k.toLowerCase())}($|[^a-z0-9+#])`, "i")] as const);

/** Returns the dictionary keywords that appear in the given text. Shared with resume matching. */
export function keywordsIn(text: string): string[] {
  const t = text.toLowerCase();
  return SKILL_RES.filter(([, re]) => re.test(t)).map(([k]) => k);
}

