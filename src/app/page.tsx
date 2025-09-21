"use client";

import { useState } from "react";
import type { CorrectedStudent } from "@/types";
import { StudentDataImporter } from "@/components/student-data-importer";
import { StudentDataTable } from "@/components/student-data-table";

export default function Home() {
  const [students, setStudents] = useState<CorrectedStudent[]>([]);

  const handleReset = () => {
    setStudents([]);
  };

  return (
    <main className="container mx-auto px-4 py-8 md:py-12">
      {students.length === 0 ? (
        <StudentDataImporter onImport={setStudents} />
      ) : (
        <StudentDataTable
          initialStudents={students}
          onReset={handleReset}
        />
      )}
    </main>
  );
}
