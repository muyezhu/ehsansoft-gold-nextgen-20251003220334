'use client';

import React from 'react';
import { Input } from "@/components/ui/input";
import { Search } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AppealStatus, AppealType } from './AppealTypes';
import { formatAppealStatus, formatAppealType } from './AppealUtils';

interface AppealFiltersProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  statusFilter: string;
  onStatusFilterChange: (value: string) => void;
  typeFilter: string;
  onTypeFilterChange: (value: string) => void;
}

/**
 * Component for filtering appeals by search term, status, and type
 */
export function AppealFilters({
  searchTerm,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  typeFilter,
  onTypeFilterChange,
}: AppealFiltersProps) {
  return (
    <div className="flex flex-wrap gap-2 md:flex-nowrap">
      <div className="flex-1 min-w-[200px]">
        <Input
          placeholder="Search appeals..."
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full"
        />
      </div>
      
      <div className="min-w-[150px]">
        <Select value={statusFilter} onValueChange={onStatusFilterChange}>
          <SelectTrigger>
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {Object.values(AppealStatus).map((status) => (
              <SelectItem key={status} value={status}>
                {formatAppealStatus(status)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      
      <div className="min-w-[150px]">
        <Select value={typeFilter} onValueChange={onTypeFilterChange}>
          <SelectTrigger>
            <SelectValue placeholder="Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            {Object.values(AppealType).map((type) => (
              <SelectItem key={type} value={type}>
                {formatAppealType(type)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

export default AppealFilters; 