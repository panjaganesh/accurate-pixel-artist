// Browser-only resume text extraction. All heavy libraries are dynamically
// imported inside the functions so nothing ships to the SSR bundle.

const MAX_BYTES = 5 * 1024 * 1024;

export const ACCEPTED_RESUME_TYPES = ".pdf,.docx,.txt,.md";

async function extractPdf(file: File): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  const workerUrl = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    pages.push(content.items.map((item) => ("str" in item ? item.str : "")).join(" "));
  }
  return pages.join("\n\n");
}

async function extractDocx(file: File): Promise<string> {
  const mammoth = await import("mammoth/mammoth.browser");
  const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
  return result.value;
}

/** Extract plain text from an uploaded resume file. Throws with a user-friendly message. */
export async function extractResumeText(file: File): Promise<string> {
  if (file.size > MAX_BYTES) throw new Error("That file is over 5 MB. Please use a smaller file.");
  const name = file.name.toLowerCase();
  let text: string;
  if (name.endsWith(".pdf")) text = await extractPdf(file);
  else if (name.endsWith(".docx")) text = await extractDocx(file);
  else if (name.endsWith(".txt") || name.endsWith(".md")) text = await file.text();
  else throw new Error("Please upload a PDF, Word (.docx), or plain-text file.");
  text = text.replace(/\r/g, "").replace(/[ \t]+\n/g, "\n").trim();
  if (text.length < 50) throw new Error("Couldn't read enough text from that file. Try pasting your resume instead.");
  return text.slice(0, 20000);
}
