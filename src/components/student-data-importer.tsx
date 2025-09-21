"use client";

import { useState, useCallback, useRef } from "react";
import { UploadCloud, FileText, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { getCorrectionSuggestion } from "@/app/actions";
import { parseCsv } from "@/lib/csv";
import type { CorrectedStudent, StudentData } from "@/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Logo } from "./logo";
import Image from 'next/image';
import { PlaceHolderImages } from '@/lib/placeholder-images';

interface StudentDataImporterProps {
  onImport: (students: CorrectedStudent[]) => void;
}

export function StudentDataImporter({ onImport }: StudentDataImporterProps) {
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [fileName, setFileName] = useState<string | null>(null);
  const [parsedData, setParsedData] = useState<{ headers: string[], data: StudentData[] } | null>(null);
  const [nameColumn, setNameColumn] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (file: File | null) => {
    if (!file) return;

    if (file.type !== "text/csv") {
      toast({
        title: "Invalid File Type",
        description: "Please upload a CSV file.",
        variant: "destructive",
      });
      return;
    }

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      const parsed = parseCsv(content);
      if (parsed.data.length === 0) {
        toast({
          title: "Empty File",
          description: "The uploaded CSV file is empty or invalid.",
          variant: "destructive",
        });
        return;
      }
      setParsedData(parsed);
      // Auto-select 'name' column or the first column
      const defaultNameCol = parsed.headers.find(h => h.toLowerCase() === 'name') || parsed.headers[0];
      setNameColumn(defaultNameCol);
    };
    reader.readAsText(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (isProcessing) return;
    const file = e.dataTransfer.files[0];
    handleFileChange(file);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const processData = useCallback(async () => {
    if (!parsedData || !nameColumn) return;

    setIsProcessing(true);
    setProgress(0);

    try {
      const studentChunks = parsedData.data;
      const totalStudents = studentChunks.length;
      let processedCount = 0;
      
      const correctedStudents: CorrectedStudent[] = [];

      for (const student of studentChunks) {
        const name = student[nameColumn];
        const suggestion = await getCorrectionSuggestion(name);

        correctedStudents.push({
          id: `student-${processedCount}`,
          original: student,
          correctedName: suggestion.correctedName,
          suggestion: {
            reason: suggestion.reason,
            confidence: suggestion.confidence,
          },
          isEdited: false,
        });

        processedCount++;
        setProgress((processedCount / totalStudents) * 100);
      }
      
      onImport(correctedStudents);
    } catch (error) {
      console.error(error);
      toast({
        title: "Processing Error",
        description: "An error occurred while processing the data.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  }, [parsedData, nameColumn, onImport, toast]);
  
  const heroImage = PlaceHolderImages.find(img => img.id === 'importer-hero');

  return (
    <Card className="w-full max-w-3xl mx-auto">
      <CardHeader className="text-center">
        <div className="flex justify-center mb-4">
          <Logo />
        </div>
        <CardTitle className="text-3xl font-headline">Correct Student Names with AI</CardTitle>
        <CardDescription>
          Upload your student roster in CSV format to automatically check and correct names.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {heroImage && (
          <div className="relative w-full h-48 mb-6 rounded-lg overflow-hidden">
            <Image
              src={heroImage.imageUrl}
              alt={heroImage.description}
              fill
              style={{ objectFit: 'cover' }}
              data-ai-hint={heroImage.imageHint}
              priority
            />
          </div>
        )}
        {!isProcessing && !parsedData && (
           <div
            className="border-2 border-dashed border-primary/50 rounded-lg p-8 text-center cursor-pointer hover:bg-primary/5 transition-colors"
            onClick={() => fileInputRef.current?.click()}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
              disabled={isProcessing}
            />
            <UploadCloud className="mx-auto h-12 w-12 text-primary" />
            <p className="mt-4 font-semibold text-foreground">
              Drag & drop your CSV file here
            </p>
            <p className="text-sm text-muted-foreground">or click to browse</p>
          </div>
        )}

        {parsedData && !isProcessing && (
          <div className="space-y-4 text-center">
            <div className="flex items-center justify-center gap-2 p-4 border rounded-md bg-secondary/50">
              <FileText className="h-5 w-5 text-primary" />
              <span className="font-medium">{fileName}</span>
            </div>
            <div className="space-y-2">
              <Label htmlFor="name-column-select">Select Name Column</Label>
              <Select value={nameColumn || ''} onValueChange={setNameColumn}>
                <SelectTrigger id="name-column-select" className="w-[280px] mx-auto">
                  <SelectValue placeholder="Select column" />
                </SelectTrigger>
                <SelectContent>
                  {parsedData.headers.map(header => (
                    <SelectItem key={header} value={header}>{header}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button onClick={processData} size="lg">
              Start Name Correction
            </Button>
          </div>
        )}

        {isProcessing && (
          <div className="text-center space-y-4">
            <div className="flex items-center justify-center gap-2">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              <p className="text-lg font-semibold">Processing students...</p>
            </div>
            <Progress value={progress} className="w-full" />
            <p className="text-sm text-muted-foreground">{Math.round(progress)}% complete</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
