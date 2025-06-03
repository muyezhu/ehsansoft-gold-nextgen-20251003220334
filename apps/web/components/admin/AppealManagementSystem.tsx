'use client';

import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { toast } from "@/components/ui/use-toast";

import { AppealStatus, Appeal, AppealType, Moderator } from './AppealTypes'; // Added Moderator here
import { AppealTable } from './AppealTable';
import { AppealFilters } from './AppealFilters';
import { AppealDetailDialog } from './AppealDetailDialog';
// import { generateMockAppeals, mockModerators } from './MockDataGenerator'; // Will be removed

// Define mockModerators directly in this file
const mockModerators: Moderator[] = [
  { id: "mod-1", name: "John Smith" },
  { id: "mod-2", name: "Emma Johnson" },
  { id: "mod-3", name: "Michael Brown" },
  { id: "mod-4", name: "Sarah Davis" },
];

interface AppealManagementSystemProps {
  onAppealStatusUpdate?: (id: string, status: AppealStatus, notes: string) => void;
  onAppealAssign?: (id: string, moderatorId: string) => void;
}

/**
 * The main appeal management system component that combines all the sub-components
 */
const AppealManagementSystem: React.FC<AppealManagementSystemProps> = ({
  onAppealStatusUpdate,
  onAppealAssign,
}) => {
  // State
  const [appeals, setAppeals] = useState<Appeal[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [selectedAppeal, setSelectedAppeal] = useState<Appeal | null>(null);
  const [isAppealDetailOpen, setIsAppealDetailOpen] = useState<boolean>(false);
  const [responseNotes, setResponseNotes] = useState<string>("");
  const [assignedTo, setAssignedTo] = useState<string>("");

  // Load appeals
  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        // Call the real API endpoint instead of using mock data
        const response = await fetch('/api/admin/appeals');
        
        if (!response.ok) {
          throw new Error(`Error ${response.status}: ${response.statusText}`);
        }
        
        const data = await response.json();
        
        if (!data.success) {
          throw new Error(data.error || 'Failed to fetch appeals data');
        }
        
        setAppeals(data.data);
        setIsLoading(false);
      } catch (error) {
        console.error("Error fetching appeals:", error);
        toast({
          title: "Error",
          description: "Failed to load appeal data. Please try again.",
          variant: "destructive",
        });
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  // Filter appeals based on search and filters
  const filteredAppeals = appeals.filter((appeal) => {
    const matchesSearch = 
      searchTerm === "" || 
      appeal.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      appeal.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      appeal.description.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = 
      statusFilter === "all" || 
      appeal.status === statusFilter;
    
    const matchesType = 
      typeFilter === "all" || 
      appeal.type === typeFilter;
    
    return matchesSearch && matchesStatus && matchesType;
  });

  // Open appeal detail dialog
  const openAppealDetail = (appeal: Appeal) => {
    setSelectedAppeal(appeal);
    setResponseNotes(appeal.reviewNotes || "");
    setAssignedTo(appeal.reviewerId || "");
    setIsAppealDetailOpen(true);
  };

  // Update appeal status
  const updateAppealStatus = (status: AppealStatus) => {
    if (!selectedAppeal) return;
    
    if (status === AppealStatus.APPROVED || status === AppealStatus.REJECTED) {
      if (!responseNotes.trim()) {
        toast({
          title: "Error",
          description: "Please provide response notes for the decision.",
          variant: "destructive",
        });
        return;
      }
    }
    
    const updatedAppeal: Appeal = {
      ...selectedAppeal,
      status,
      reviewDate: new Date(),
      reviewerId: "current-moderator-id", // In a real implementation, this would be the current user's ID
      reviewerName: "Current Moderator", // In a real implementation, this would be the current user's name
      reviewNotes: responseNotes,
      decision: status === AppealStatus.APPROVED ? "Appeal approved" : 
        status === AppealStatus.REJECTED ? "Appeal rejected" : null,
    };
    
    setAppeals(appeals.map(appeal => 
      appeal.id === selectedAppeal.id ? updatedAppeal : appeal
    ));
    
    setSelectedAppeal(updatedAppeal);
    
    if (onAppealStatusUpdate) {
      onAppealStatusUpdate(selectedAppeal.id, status, responseNotes);
    }
    
    toast({
      title: `Appeal ${status.charAt(0).toUpperCase() + status.slice(1)}`,
      description: `The appeal has been marked as ${status}.`,
      variant: "default",
    });
  };

  // Assign appeal to moderator
  const assignAppeal = () => {
    if (!selectedAppeal || !assignedTo) return;
    
    const moderator = mockModerators.find(m => m.id === assignedTo);
    if (!moderator) return;
    
    const updatedAppeal: Appeal = {
      ...selectedAppeal,
      status: AppealStatus.IN_REVIEW,
      reviewerId: moderator.id,
      reviewerName: moderator.name,
    };
    
    setAppeals(appeals.map(appeal => 
      appeal.id === selectedAppeal.id ? updatedAppeal : appeal
    ));
    
    setSelectedAppeal(updatedAppeal);
    
    if (onAppealAssign) {
      onAppealAssign(selectedAppeal.id, moderator.id);
    }
    
    toast({
      title: "Appeal Assigned",
      description: `The appeal has been assigned to ${moderator.name}.`,
      variant: "default",
    });
  };

  // If loading, show loading state
  if (isLoading) {
    return (
      <div className="flex justify-center items-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <span className="mr-2 h-5 w-5 flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" 
                  stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                <polyline points="14 2 14 8 20 8"></polyline>
                <line x1="16" y1="13" x2="8" y2="13"></line>
                <line x1="16" y1="17" x2="8" y2="17"></line>
                <polyline points="10 9 9 9 8 9"></polyline>
              </svg>
            </span>
            Appeal Management System
          </CardTitle>
          <CardDescription>
            Review and respond to user appeals for moderation actions
          </CardDescription>
          
          <AppealFilters
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            typeFilter={typeFilter}
            onTypeFilterChange={setTypeFilter}
          />
        </CardHeader>
        
        <CardContent>
          <AppealTable
            appeals={filteredAppeals}
            onViewAppeal={openAppealDetail}
          />
        </CardContent>
        
        <CardFooter className="flex justify-between text-sm text-gray-500">
          <div>
            Showing {filteredAppeals.length} of {appeals.length} appeals
          </div>
          {/* Pagination could be added here */}
        </CardFooter>
      </Card>

      {/* Appeal Detail Dialog */}
      <AppealDetailDialog
        appeal={selectedAppeal}
        isOpen={isAppealDetailOpen}
        onOpenChange={setIsAppealDetailOpen}
        moderators={mockModerators}
        onStatusUpdate={updateAppealStatus}
        onAssign={assignAppeal}
        responseNotes={responseNotes}
        onResponseNotesChange={setResponseNotes}
        assignedTo={assignedTo}
        onAssignedToChange={setAssignedTo}
      />
    </div>
  );
};

export default AppealManagementSystem; 