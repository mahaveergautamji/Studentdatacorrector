
export interface StudentData {
  [key: string]: string;
}

export interface CorrectedStudent {
  id: string;
  original: StudentData;
  correctedName: string;
  suggestion?: {
    reason: string;
    confidence: number;
  };
  isEdited: boolean;
}
