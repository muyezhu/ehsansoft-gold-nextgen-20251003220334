import { createHash } from 'crypto';
import prisma from '../prisma';

type AuditLogEventData = {
  userId?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  details?: Record<string, any>;
  metadata?: Record<string, any>;
  ipAddress?: string;
};

/**
 * AuditLog service that implements a cryptographic hash chain
 * for tamper-evident audit logging
 */
export class AuditLogService {
  /**
   * Add a new entry to the audit log with hash chaining
   */
  static async logEvent(data: AuditLogEventData): Promise<void> {
    try {
      // Get the most recent audit log entry for its hash
      const lastEntry = await prisma.auditLog.findFirst({
        orderBy: {
          timestamp: 'desc',
        },
      });

      const previousHash = lastEntry?.hash || '';
      
      // Prepare data for hashing
      const timestamp = new Date();
      const dataToHash = {
        timestamp: timestamp.toISOString(),
        userId: data.userId || '',
        action: data.action,
        resourceType: data.resourceType,
        resourceId: data.resourceId || '',
        details: data.details || {},
        metadata: data.metadata || {},
        ipAddress: data.ipAddress || '',
        previousHash,
      };
      
      // Generate hash of the current entry (includes previous hash)
      const hash = this.generateHash(dataToHash);
      
      // Create the new audit log entry
      await prisma.auditLog.create({
        data: {
          timestamp,
          user_id: data.userId,
          action: data.action,
          resource_type: data.resourceType,
          resource_id: data.resourceId,
          details: data.details || {},
          metadata: data.metadata || {},
          ip_address: data.ipAddress,
          previous_hash: previousHash,
          hash,
        },
      });
    } catch (error) {
      console.error('Failed to create audit log entry:', error);
      throw error;
    }
  }
  
  /**
   * Verify the integrity of the entire audit log chain
   * Returns true if the chain is valid, false otherwise
   */
  static async verifyChain(): Promise<boolean> {
    try {
      // Get all audit log entries ordered by timestamp
      const entries = await prisma.auditLog.findMany({
        orderBy: {
          timestamp: 'asc',
        },
      });
      
      if (entries.length === 0) {
        return true; // Empty chain is valid
      }
      
      let previousHash = '';
      
      // Verify each entry in the chain
      for (const entry of entries) {
        // Verify previous hash matches
        if (entry.previous_hash !== previousHash) {
          console.error(`Chain broken at entry ${entry.id}: Previous hash mismatch`);
          return false;
        }
        
        // Recalculate hash to verify it hasn't been tampered with
        const dataToHash = {
          timestamp: entry.timestamp.toISOString(),
          userId: entry.user_id || '',
          action: entry.action,
          resourceType: entry.resource_type,
          resourceId: entry.resource_id || '',
          details: entry.details || {},
          metadata: entry.metadata || {},
          ipAddress: entry.ip_address || '',
          previousHash: entry.previous_hash || '',
        };
        
        const calculatedHash = this.generateHash(dataToHash);
        
        // Verify hash matches
        if (calculatedHash !== entry.hash) {
          console.error(`Chain broken at entry ${entry.id}: Hash mismatch`);
          return false;
        }
        
        // Update previous hash for next iteration
        previousHash = entry.hash;
      }
      
      return true; // Chain is valid
    } catch (error) {
      console.error('Failed to verify audit log chain:', error);
      throw error;
    }
  }
  
  /**
   * Get audit log entries with optional filtering
   */
  static async getAuditLogs({
    userId,
    resourceType,
    resourceId,
    action,
    startDate,
    endDate,
    limit = 50,
    offset = 0,
  }: {
    userId?: string;
    resourceType?: string;
    resourceId?: string;
    action?: string;
    startDate?: Date;
    endDate?: Date;
    limit?: number;
    offset?: number;
  }) {
    try {
      // Build filter conditions
      const where: any = {};
      
      if (userId) {
        where.user_id = userId;
      }
      
      if (resourceType) {
        where.resource_type = resourceType;
      }
      
      if (resourceId) {
        where.resource_id = resourceId;
      }
      
      if (action) {
        where.action = action;
      }
      
      // Date range filtering
      if (startDate || endDate) {
        where.timestamp = {};
        
        if (startDate) {
          where.timestamp.gte = startDate;
        }
        
        if (endDate) {
          where.timestamp.lte = endDate;
        }
      }
      
      // Count total matching entries
      const totalCount = await prisma.auditLog.count({ where });
      
      // Get paginated results
      const logs = await prisma.auditLog.findMany({
        where,
        orderBy: {
          timestamp: 'desc',
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
        take: limit,
        skip: offset,
      });
      
      return {
        logs,
        pagination: {
          total: totalCount,
          limit,
          offset,
        },
      };
    } catch (error) {
      console.error('Failed to get audit logs:', error);
      throw error;
    }
  }
  
  /**
   * Generate a SHA-256 hash of the provided data
   */
  private static generateHash(data: any): string {
    const jsonString = JSON.stringify(data);
    return createHash('sha256').update(jsonString).digest('hex');
  }
} 