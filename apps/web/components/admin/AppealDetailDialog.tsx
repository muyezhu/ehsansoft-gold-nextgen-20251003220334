'use client';

import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  FileText, User, AlertTriangle, Calendar, Archive, 
  CheckCircle, XCircle
} from 'lucide-react';
import { toast } from "@/components/ui/use-toast";
import { Appeal, AppealStatus, Moderator } from './AppealTypes';
import { formatDate, getStatusBadge } from './AppealUtils';

interface AppealDetailDialogProps {
  appeal: Appeal | null;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  moderators: Moderator[];
  onStatusUpdate: (status: AppealStatus) => void;
  onAssign: () => void;
  responseNotes: string;
  onResponseNotesChange: (notes: string) => void;
  assignedTo: string;
  onAssignedToChange: (moderatorId: string) => void;
}

/**
 * Dialog component for viewing and responding to an appeal
 */
export function AppealDetailDialog({
  appeal,
  isOpen,
  onOpenChange,
  moderators,
  onStatusUpdate,
  onAssign,
  responseNotes,
  onResponseNotesChange,
  assignedTo,
  onAssignedToChange,
}: AppealDetailDialogProps) {
  if (!appeal) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px]">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <FileText className="mr-2 h-5 w-5" />
            Appeal #{appeal.id}
          </DialogTitle>
          <DialogDescription>
            Review and respond to this user appeal
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6 py-4">
          {/* Appeal Overview */}
          <div className="grid grid-cols-2 gap-x-4 gap-y-2">
            <div className="col-span-2 flex justify-between items-center border-b pb-2">
              <h3 className="text-lg font-medium">Appeal Overview</h3>
              {getStatusBadge(appeal.status)}
            </div>
            
            <div className="flex items-center space-x-2">
              <User className="h-4 w-4 text-gray-500" />
              <span className="text-sm text-gray-500">User:</span>
              <span className="text-sm font-medium">{appeal.userName}</span>
            </div>
            
            <div className="flex items-center space-x-2">
              <AlertTriangle className="h-4 w-4 text-gray-500" />
              <span className="text-sm text-gray-500">Type:</span>
              <span className="text-sm">{appeal.originalActionType}</span>
            </div>
            
            <div className="flex items-center space-x-2">
              <Calendar className="h-4 w-4 text-gray-500" />
              <span className="text-sm text-gray-500">Appeal Date:</span>
              <span className="text-sm">{formatDate(appeal.appealDate)}</span>
            </div>
            
            <div className="flex items-center space-x-2">
              <Calendar className="h-4 w-4 text-gray-500" />
              <span className="text-sm text-gray-500">Original Action Date:</span>
              <span className="text-sm">{formatDate(appeal.originalActionDate)}</span>
            </div>
          </div>
          
          {/* Appeal Content */}
          <div className="space-y-3">
            <h3 className="text-md font-medium">Appeal Reason</h3>
            <div className="p-3 border rounded-md bg-gray-50">
              <p className="text-sm font-medium">{appeal.reason}</p>
            </div>
            
            <h3 className="text-md font-medium">Appeal Description</h3>
            <div className="p-3 border rounded-md bg-gray-50">
              <p className="text-sm">{appeal.description}</p>
            </div>
            
            {appeal.attachments.length > 0 && (
              <div className="space-y-1">
                <h3 className="text-md font-medium">Attachments</h3>
                <div className="flex flex-wrap gap-2">
                  {appeal.attachments.map((attachment, index) => (
                    <Button key={index} variant="outline" size="sm" className="text-xs">
                      <Archive className="mr-1 h-3 w-3" />
                      {attachment}
                    </Button>
                  ))}
                </div>
              </div>
            )}
            
            {appeal.reviewNotes && (
              <div className="space-y-1">
                <h3 className="text-md font-medium">Previous Review Notes</h3>
                <div className="p-3 border rounded-md bg-gray-50">
                  <p className="text-sm italic">{appeal.reviewNotes}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    By {appeal.reviewerName} on {formatDate(appeal.reviewDate)}
                  </p>
                </div>
              </div>
            )}
          </div>
          
          {/* Response Form */}
          <div className="space-y-3 border-t pt-3">
            <h3 className="text-md font-medium">Appeal Response</h3>
            
            {(appeal.status === AppealStatus.PENDING || appeal.status === AppealStatus.IN_REVIEW) && (
              <>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Assign to Moderator</label>
                  <Select value={assignedTo} onValueChange={onAssignedToChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select moderator" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">Unassigned</SelectItem>
                      {moderators.map((moderator) => (
                        <SelectItem key={moderator.id} value={moderator.id}>
                          {moderator.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="mt-1"
                    onClick={onAssign}
                    disabled={!assignedTo || assignedTo === appeal.reviewerId}
                  >
                    Assign
                  </Button>
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-medium">Response Notes</label>
                  <Textarea
                    value={responseNotes}
                    onChange={(e) => onResponseNotesChange(e.target.value)}
                    placeholder="Enter your decision and reasoning..."
                    rows={4}
                  />
                </div>
                
                <div className="flex justify-end space-x-2">
                  <Button 
                    variant="destructive" 
                    onClick={() => onStatusUpdate(AppealStatus.REJECTED)}
                    disabled={!responseNotes.trim()}
                  >
                    <XCircle className="mr-2 h-4 w-4" />
                    Reject Appeal
                  </Button>
                  <Button 
                    variant="default" 
                    onClick={() => onStatusUpdate(AppealStatus.APPROVED)}
                    disabled={!responseNotes.trim()}
                  >
                    <CheckCircle className="mr-2 h-4 w-4" />
                    Approve Appeal
                  </Button>
                </div>
              </>
            )}
            
            {appeal.status !== AppealStatus.PENDING && appeal.status !== AppealStatus.IN_REVIEW && (
              <div className="p-3 border rounded-md bg-gray-50">
                <div className="flex items-center space-x-2 mb-2">
                  {appeal.status === AppealStatus.APPROVED ? (
                    <CheckCircle className="h-5 w-5 text-green-500" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-500" />
                  )}
                  <span className="font-medium">
                    {appeal.status === AppealStatus.APPROVED ? "Appeal Approved" : "Appeal Rejected"}
                  </span>
                </div>
                <p className="text-sm">{appeal.decision}</p>
                <p className="text-xs text-gray-500 mt-2">
                  Decision by {appeal.reviewerName} on {formatDate(appeal.reviewDate)}
                </p>
              </div>
            )}
          </div>
        </div>
        
        <DialogFooter>
          {(appeal.status === AppealStatus.PENDING || appeal.status === AppealStatus.IN_REVIEW) && (
            <Button 
              variant="outline" 
              onClick={() => onStatusUpdate(AppealStatus.ESCALATED)}
            >
              Escalate to Senior Moderator
            </Button>
          )}
          <Button onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default AppealDetailDialog; 