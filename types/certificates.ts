export interface Certificate {
  id: string;
  certId?: string;
  studentName?: string;
  name?: string;
  course?: string;
  completionDate?: string;
  date?: string;
  fileName?: string;
  mimeType?: string;
  link?: string; // URL to the certificate file (PDF)
  chunkCount?: number; // number of Redis blob chunks the file is stored as (>=1)
}