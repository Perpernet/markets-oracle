import fs from 'fs';
import path from 'path';

interface BraveLogEntry {
  timestamp: string;
  query: string;
  optimizedQuery: string;
  responseStatus: number;
  responseData: any;
  error?: string;
  rateLimitInfo?: {
    remaining: string | null;
    reset: string | null;
  };
  requestId: string;
}

class BraveLogger {
  private logDir: string;
  private maxLogFiles: number = 10; // Keep last 10 log files

  constructor() {
    this.logDir = path.join(process.cwd(), 'logs', 'brave-api');
    this.ensureLogDirectory();
  }

  private ensureLogDirectory(): void {
    if (!fs.existsSync(this.logDir)) {
      fs.mkdirSync(this.logDir, { recursive: true });
    }
  }

  private getLogFileName(): string {
    const date = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    return `brave-api-${date}.json`;
  }

  private cleanupOldLogs(): void {
    try {
      const files = fs.readdirSync(this.logDir)
        .filter(file => file.startsWith('brave-api-') && file.endsWith('.json'))
        .sort()
        .reverse();

      // Keep only the most recent files
      if (files.length > this.maxLogFiles) {
        const filesToDelete = files.slice(this.maxLogFiles);
        filesToDelete.forEach(file => {
          fs.unlinkSync(path.join(this.logDir, file));
        });
        console.log(`🧹 Cleaned up ${filesToDelete.length} old Brave API log files`);
      }
    } catch (error) {
      console.error('❌ Error cleaning up old log files:', error);
    }
  }

  logSuccess(entry: Omit<BraveLogEntry, 'timestamp'>): void {
    const logEntry: BraveLogEntry = {
      ...entry,
      timestamp: new Date().toISOString()
    };

    this.writeLogEntry(logEntry);
  }

  logError(query: string, error: any, requestId: string): void {
    const logEntry: BraveLogEntry = {
      timestamp: new Date().toISOString(),
      query,
      optimizedQuery: query, // No optimization on error
      responseStatus: 0,
      responseData: null,
      error: error instanceof Error ? error.message : String(error),
      requestId
    };

    this.writeLogEntry(logEntry);
  }

  private writeLogEntry(entry: BraveLogEntry): void {
    try {
      const logFile = path.join(this.logDir, this.getLogFileName());
      let logs: BraveLogEntry[] = [];

      // Read existing logs if file exists
      if (fs.existsSync(logFile)) {
        const content = fs.readFileSync(logFile, 'utf8');
        try {
          logs = JSON.parse(content);
        } catch (parseError) {
          console.error('❌ Error parsing existing log file, starting fresh');
          logs = [];
        }
      }

      // Add new entry
      logs.push(entry);

      // Write back to file
      fs.writeFileSync(logFile, JSON.stringify(logs, null, 2));

      // Cleanup old logs periodically
      if (Math.random() < 0.1) { // 10% chance to cleanup on each log
        this.cleanupOldLogs();
      }

      console.log(`📝 Brave API log saved: ${entry.query} -> ${logFile}`);
    } catch (error) {
      console.error('❌ Error writing Brave API log:', error);
    }
  }

  getRecentLogs(limit: number = 5): BraveLogEntry[] {
    try {
      const logFile = path.join(this.logDir, this.getLogFileName());
      if (!fs.existsSync(logFile)) {
        return [];
      }

      const content = fs.readFileSync(logFile, 'utf8');
      const logs: BraveLogEntry[] = JSON.parse(content);
      return logs.slice(-limit).reverse(); // Return most recent first
    } catch (error) {
      console.error('❌ Error reading Brave API logs:', error);
      return [];
    }
  }

  getLogStats(): { totalEntries: number; successRate: number; errorRate: number } {
    try {
      const logFile = path.join(this.logDir, this.getLogFileName());
      if (!fs.existsSync(logFile)) {
        return { totalEntries: 0, successRate: 0, errorRate: 0 };
      }

      const content = fs.readFileSync(logFile, 'utf8');
      const logs: BraveLogEntry[] = JSON.parse(content);

      const totalEntries = logs.length;
      const errorEntries = logs.filter(log => log.error).length;
      const successEntries = totalEntries - errorEntries;

      return {
        totalEntries,
        successRate: totalEntries > 0 ? (successEntries / totalEntries) * 100 : 0,
        errorRate: totalEntries > 0 ? (errorEntries / totalEntries) * 100 : 0
      };
    } catch (error) {
      console.error('❌ Error calculating log stats:', error);
      return { totalEntries: 0, successRate: 0, errorRate: 0 };
    }
  }
}

// Export singleton instance
export const braveLogger = new BraveLogger(); 