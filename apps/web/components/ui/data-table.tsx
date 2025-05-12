'use client';

import React, { useState } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./table";
import { Button } from './button';
import { ChevronDown, ChevronUp, ArrowUpDown } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface Column<T> {
  id: string;
  header: string;
  accessorKey: keyof T | ((row: T) => any);
  cell?: (row: T) => React.ReactNode;
  sortable?: boolean;
  className?: string;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  isLoading?: boolean;
  noResultsMessage?: string;
  className?: string;
  onRowClick?: (row: T) => void;
}

export function DataTable<T>({
  columns,
  data,
  isLoading = false,
  noResultsMessage = 'No results found',
  className,
  onRowClick,
}: DataTableProps<T>) {
  const [sorting, setSorting] = useState<{
    column: string | null;
    direction: 'asc' | 'desc' | null;
  }>({
    column: null,
    direction: null,
  });

  // Handle sorting
  const sortedData = React.useMemo(() => {
    if (!sorting.column || !sorting.direction) {
      return data;
    }

    return [...data].sort((a, b) => {
      const column = columns.find((col) => col.id === sorting.column);
      if (!column) return 0;

      let aValue, bValue;
      if (typeof column.accessorKey === 'function') {
        aValue = column.accessorKey(a);
        bValue = column.accessorKey(b);
      } else {
        aValue = a[column.accessorKey];
        bValue = b[column.accessorKey];
      }

      // Handle different types of values
      if (aValue === null || aValue === undefined) return 1;
      if (bValue === null || bValue === undefined) return -1;

      if (typeof aValue === 'string') {
        aValue = aValue.toLowerCase();
        bValue = String(bValue).toLowerCase();
      }

      if (sorting.direction === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });
  }, [data, sorting.column, sorting.direction, columns]);

  const handleSort = (columnId: string) => {
    setSorting((prev) => {
      // If clicking on a new column, sort ascending
      if (prev.column !== columnId) {
        return { column: columnId, direction: 'asc' };
      }

      // If clicking on the current column, cycle through sort directions
      if (prev.direction === 'asc') {
        return { column: columnId, direction: 'desc' };
      }
      if (prev.direction === 'desc') {
        return { column: null, direction: null };
      }

      // Default case - sort ascending
      return { column: columnId, direction: 'asc' };
    });
  };

  const getSortIcon = (columnId: string) => {
    if (sorting.column !== columnId) {
      return <ArrowUpDown className="h-4 w-4" />;
    }
    if (sorting.direction === 'asc') {
      return <ChevronUp className="h-4 w-4" />;
    }
    return <ChevronDown className="h-4 w-4" />;
  };

  if (isLoading) {
    return (
      <div className="w-full py-10 flex items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
          <span className="text-sm text-gray-500">Loading...</span>
        </div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="w-full py-10 flex items-center justify-center">
        <span className="text-sm text-gray-500">{noResultsMessage}</span>
      </div>
    );
  }

  const getCellValue = (row: T, column: Column<T>) => {
    if (column.cell) {
      return column.cell(row);
    }

    if (typeof column.accessorKey === 'function') {
      return column.accessorKey(row);
    }

    return row[column.accessorKey];
  };

  return (
    <div className={cn("rounded-md border", className)}>
      <Table>
        <TableHeader>
          <TableRow>
            {columns.map((column) => (
              <TableHead
                key={column.id}
                className={cn(
                  column.sortable && "cursor-pointer select-none",
                  column.className
                )}
                onClick={() => column.sortable && handleSort(column.id)}
              >
                <div className="flex items-center">
                  {column.header}
                  {column.sortable && (
                    <Button variant="ghost" size="sm" className="p-0 h-8 w-8 ml-1">
                      {getSortIcon(column.id)}
                    </Button>
                  )}
                </div>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {sortedData.map((row, idx) => (
            <TableRow 
              key={idx} 
              onClick={() => onRowClick && onRowClick(row)}
              className={onRowClick ? "cursor-pointer hover:bg-gray-50" : ""}
            >
              {columns.map((column) => (
                <TableCell key={column.id} className={column.className}>
                  {getCellValue(row, column)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
} 