import React, { useState, useMemo } from 'react';
import { ChevronDown, ChevronUp, Activity, Clock } from 'lucide-react';

// Define a type for the execution log entries
interface ExecutionLogEntry {
  component: string;
  reason: string;
  success: boolean;
  timestamp: string;
  duration?: number;
  apiUsed?: boolean;
  modelType?: string;
  errorDetails?: any;
  result?: any;
}

// Define props type for the component
interface AgentExecutionLogProps {
  executionLog: ExecutionLogEntry[];
}

const AgentExecutionLog: React.FC<AgentExecutionLogProps> = ({ executionLog }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  
  // Calculate total time from all entries with duration
  const totalExecutionTime = useMemo(() => {
    if (!executionLog || executionLog.length === 0) return 0;
    return executionLog.reduce((total, entry) => total + (entry.duration || 0), 0);
  }, [executionLog]);
  
  if (!executionLog || executionLog.length === 0) return null;
  
  return (
    <div className="mt-2 border border-gray-200 dark:border-gray-700 rounded-md overflow-hidden">
      <div 
        className="flex justify-between items-center p-2 bg-gray-100 dark:bg-gray-800 cursor-pointer"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center">
          <Activity size={16} className="mr-2 text-blue-500" />
          <span className="text-sm font-medium">Agent Execution Log ({executionLog.length} steps)</span>
        </div>
        {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </div>
      
      {isExpanded && (
        <div className="p-3 bg-white dark:bg-gray-900 text-sm">
          <div className="flex items-center mb-2 text-xs text-gray-500">
            <Clock size={12} className="mr-1" />
            <span>Total execution time: {totalExecutionTime || '0'}ms</span>
          </div>
          
          <div className="space-y-3">
            {executionLog.map((step, index) => (
              <div key={index} className="border-l-2 border-blue-400 pl-3 py-1">
                <div className="font-medium">{index + 1}. Using {step.component}</div>
                <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">{step.reason}</div>
                <div className="text-xs bg-gray-50 dark:bg-gray-800 p-2 rounded">
                  {step.result && typeof step.result === 'string' 
                    ? step.result.substring(0, 100) + (step.result.length > 100 ? '...' : '')
                    : JSON.stringify(step.result)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default AgentExecutionLog; 