'use client';

import React from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Appeal } from './AppealTypes';
import { formatDate, getStatusBadge, getTypeBadge, getPriorityBadge } from './AppealUtils';

interface AppealTableProps {
  appeals: Appeal[];
  onViewAppeal: (appeal: Appeal) => void;
}

/**
 * Component to display a table of appeals with filtering
 */
export function AppealTable({ appeals, onViewAppeal }: AppealTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>ID</TableHead>
          <TableHead>User</TableHead>
          <TableHead>Type</TableHead>
          <TableHead>Appeal Date</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Priority</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {appeals.length > 0 ? (
          appeals.map((appeal) => (
            <TableRow key={appeal.id}>
              <TableCell className="font-mono text-xs">{appeal.id}</TableCell>
              <TableCell>{appeal.userName}</TableCell>
              <TableCell>{getTypeBadge(appeal.type)}</TableCell>
              <TableCell>{formatDate(appeal.appealDate)}</TableCell>
              <TableCell>{getStatusBadge(appeal.status)}</TableCell>
              <TableCell>{getPriorityBadge(appeal.priority)}</TableCell>
              <TableCell className="text-right">
                <Button variant="ghost" size="sm" onClick={() => onViewAppeal(appeal)}>
                  <span className="mr-2 h-4 w-4 flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" 
                        stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                      <circle cx="12" cy="12" r="3"></circle>
                    </svg>
                  </span>
                  View Details
                </Button>
              </TableCell>
            </TableRow>
          ))
        ) : (
          <TableRow>
            <TableCell colSpan={7} className="text-center py-4">
              No appeals found matching the current filters.
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  );
}

export default AppealTable; 