"use client";

import { useState, useMemo, useEffect } from 'react';
import { CorrectedStudent } from '@/types';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { ArrowUpDown, Download, Trash2, Undo } from 'lucide-react';
import { generateCsv } from '@/lib/csv';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Logo } from './logo';

interface StudentDataTableProps {
  initialStudents: CorrectedStudent[];
  onReset: () => void;
}

type FilterType = 'all' | 'review' | 'edited';
type SortKey = 'originalName' | 'correctedName' | 'confidence';

const EditableCell = ({ value, onSave }: { value: string; onSave: (newValue: string) => void }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [currentValue, setCurrentValue] = useState(value);

  useEffect(() => {
    setCurrentValue(value);
  }, [value]);

  const handleSave = () => {
    setIsEditing(false);
    onSave(currentValue);
  };

  if (isEditing) {
    return (
      <Input
        value={currentValue}
        onChange={(e) => setCurrentValue(e.target.value)}
        onBlur={handleSave}
        onKeyDown={(e) => e.key === 'Enter' && handleSave()}
        autoFocus
        className="h-8"
      />
    );
  }

  return (
    <div onClick={() => setIsEditing(true)} className="cursor-pointer min-h-[32px] flex items-center">
      {value}
    </div>
  );
};


export function StudentDataTable({ initialStudents, onReset }: StudentDataTableProps) {
  const [students, setStudents] = useState(initialStudents);
  const [filter, setFilter] = useState<FilterType>('all');
  const [sortConfig, setSortConfig] = useState<{ key: SortKey; direction: 'asc' | 'desc' } | null>(null);

  const handleUpdateName = (studentId: string, newName: string) => {
    setStudents(prev =>
      prev.map(s =>
        s.id === studentId ? { ...s, correctedName: newName, isEdited: s.original.name !== newName } : s
      )
    );
  };
  
  const handleDownload = () => {
    const dataToExport = students.map(s => {
      const { id, original, correctedName, suggestion, isEdited, ...rest } = s;
      const originalNameKey = Object.keys(original).find(k => k.toLowerCase() === 'name') || Object.keys(original)[0];
      return {
        ...original,
        [originalNameKey]: original[originalNameKey], // Ensure original name is correct
        corrected_name: correctedName,
        correction_reason: suggestion?.reason || '',
        correction_confidence: suggestion?.confidence.toFixed(2) || '',
      };
    });
    const csvString = generateCsv(dataToExport);
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'corrected_students.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const requestSort = (key: SortKey) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const filteredAndSortedStudents = useMemo(() => {
    let sortableStudents = [...students];

    if (filter === 'review') {
      sortableStudents = sortableStudents.filter(s => (s.suggestion?.confidence ?? 1) < 0.9 && !s.isEdited);
    } else if (filter === 'edited') {
      sortableStudents = sortableStudents.filter(s => s.isEdited);
    }

    if (sortConfig !== null) {
      sortableStudents.sort((a, b) => {
        let aValue, bValue;
        if (sortConfig.key === 'confidence') {
          aValue = a.suggestion?.confidence ?? 0;
          bValue = b.suggestion?.confidence ?? 0;
        } else if (sortConfig.key === 'originalName') {
           const originalNameKey = Object.keys(a.original).find(k => k.toLowerCase() === 'name') || Object.keys(a.original)[0];
           aValue = a.original[originalNameKey];
           bValue = b.original[originalNameKey];
        } else {
           aValue = a.correctedName;
           bValue = b.correctedName;
        }

        if (aValue < bValue) {
          return sortConfig.direction === 'asc' ? -1 : 1;
        }
        if (aValue > bValue) {
          return sortConfig.direction === 'asc' ? 1 : -1;
        }
        return 0;
      });
    }

    return sortableStudents;
  }, [students, filter, sortConfig]);

  const originalHeaders = initialStudents.length > 0 ? Object.keys(initialStudents[0].original).filter(h => h.toLowerCase() !== 'name') : [];
  const originalNameKey = initialStudents.length > 0 ? Object.keys(initialStudents[0].original).find(k => k.toLowerCase() === 'name') || Object.keys(initialStudents[0].original)[0] : 'name';


  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
            <div>
                <Logo />
                <CardTitle className="mt-2">Review Student Data</CardTitle>
                <CardDescription>Review AI suggestions, make manual edits, and export your corrected data.</CardDescription>
            </div>
            <div className="flex-shrink-0 flex gap-2">
                <Button variant="outline" onClick={onReset}><Undo className="mr-2 h-4 w-4" /> Start Over</Button>
                <Button onClick={handleDownload}><Download className="mr-2 h-4 w-4" /> Download CSV</Button>
            </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="mb-4">
          <Tabs value={filter} onValueChange={(value) => setFilter(value as FilterType)}>
            <TabsList>
              <TabsTrigger value="all">All ({students.length})</TabsTrigger>
              <TabsTrigger value="review">Needs Review ({students.filter(s => (s.suggestion?.confidence ?? 1) < 0.9 && !s.isEdited).length})</TabsTrigger>
              <TabsTrigger value="edited">Manually Edited ({students.filter(s => s.isEdited).length})</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <div className="overflow-x-auto rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>
                  <Button variant="ghost" onClick={() => requestSort('originalName')}>
                    Original Name <ArrowUpDown className="ml-2 h-4 w-4" />
                  </Button>
                </TableHead>
                <TableHead>
                   <Button variant="ghost" onClick={() => requestSort('correctedName')}>
                    Corrected Name <ArrowUpDown className="ml-2 h-4 w-4" />
                  </Button>
                </TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>
                  <Button variant="ghost" onClick={() => requestSort('confidence')}>
                    Confidence <ArrowUpDown className="ml-2 h-4 w-4" />
                  </Button>
                </TableHead>
                {originalHeaders.map(header => <TableHead key={header}>{header}</TableHead>)}
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAndSortedStudents.map(student => (
                <TableRow key={student.id}>
                  <TableCell>{student.original[originalNameKey]}</TableCell>
                  <TableCell className='min-w-[200px]'>
                    <EditableCell
                      value={student.correctedName}
                      onSave={(newValue) => handleUpdateName(student.id, newValue)}
                    />
                  </TableCell>
                  <TableCell className='min-w-[250px]'>{student.suggestion?.reason}</TableCell>
                  <TableCell>
                    {student.suggestion && (
                      <Badge variant={student.suggestion.confidence > 0.9 ? 'default' : student.suggestion.confidence > 0.7 ? 'secondary' : 'destructive'} className="bg-accent text-accent-foreground">
                        {(student.suggestion.confidence * 100).toFixed(0)}%
                      </Badge>
                    )}
                  </TableCell>
                  {originalHeaders.map(header => <TableCell key={header}>{student.original[header]}</TableCell>)}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        {filteredAndSortedStudents.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <p>No students match the current filter.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
