export type ShowcaseCategory = "Word Processing" | "Presentations" | "Spreadsheets";

export interface ShowcaseItem {
  id: string;
  serial: string; // sequential unique serial, e.g. LIA-0001
  initials: string; // student initials, e.g. "A.B."
  subject: string; // Word / PowerPoint / Excel
  category: ShowcaseCategory;
  title: string;
  fileName: string;
  mimeType: string;
  link: string; // /api/showcase/file/{id}
  createdAt: string;
}