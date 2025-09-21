
import { StudentData } from "@/types";

export function parseCsv(csvString: string): { headers: string[], data: StudentData[] } {
  const rows = csvString.trim().split(/\r?\n/);
  if (rows.length === 0) {
    return { headers: [], data: [] };
  }

  const headers = rows[0].split(',').map(h => h.trim());
  const data = rows.slice(1).map(row => {
    const values = row.split(',');
    return headers.reduce((obj, header, index) => {
      obj[header] = values[index]?.trim() || '';
      return obj;
    }, {} as StudentData);
  });

  return { headers, data };
}

export function generateCsv(data: StudentData[]): string {
  if (data.length === 0) {
    return "";
  }
  const headers = Object.keys(data[0]);
  const headerString = headers.join(',');
  const rows = data.map(row =>
    headers.map(header => {
      const value = row[header] || '';
      // Handle values containing commas by wrapping them in quotes
      if (typeof value === 'string' && value.includes(',')) {
        return `"${value}"`;
      }
      return value;
    }).join(',')
  );

  return [headerString, ...rows].join('\n');
}
