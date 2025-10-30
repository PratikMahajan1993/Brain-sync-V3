import { ChevronDown, ChevronUp } from 'lucide-react';
import React, { useState } from 'react';
import { DebugLog, PerformanceTrackingService } from '../../services/PerformanceTrackingService';

interface RAGDebugPanelProps {
  strategyId: string;
}

const formatDebugData = (data: any): React.ReactNode => {
  if (!data || typeof data !== 'object') {
    return <pre className="text-xs">{JSON.stringify(data, null, 2)}</pre>;
  }

  // Format common data structures
  if (Array.isArray(data)) {
    return (
      <ul className="list-disc list-inside space-y-1">
        {data.map((item, idx) => (
          <li key={idx} className="text-xs">{JSON.stringify(item, null, 2)}</li>
        ))}
      </ul>
    );
  }

  // Format objects with specific keys
  const elements: React.ReactNode[] = [];

  if (data.errorCode) {
    elements.push(<div key="code" className="text-xs">Code: {data.errorCode}</div>);
  }
  if (data.errorMessage) {
    elements.push(<div key="msg" className="text-xs">Message: {data.errorMessage}</div>);
  }
  if (data.errorDetails) {
    elements.push(<div key="details" className="text-xs">Details: {data.errorDetails}</div>);
  }
  if (data.errorHint) {
    elements.push(<div key="hint" className="text-xs">Hint: {data.errorHint}</div>);
  }
  if (data.message) {
    elements.push(<div key="msg2" className="text-xs">Message: {data.message}</div>);
  }
  if (data.stack) {
    elements.push(<div key="stack" className="text-xs text-red-600">Stack: {data.stack}</div>);
  }
  if (data.name) {
    elements.push(<div key="name" className="text-xs">Error Type: {data.name}</div>);
  }
  if (data.duration !== undefined) {
    elements.push(<div key="duration" className="text-xs">Duration: {typeof data.duration === 'number' ? `${data.duration.toFixed(2)}ms` : data.duration}</div>);
  }
  if (data.time !== undefined) {
    elements.push(<div key="time" className="text-xs">Duration: {typeof data.time === 'number' ? `${data.time.toFixed(2)}ms` : data.time}</div>);
  }
  if (data.chunksRetrieved !== undefined) {
    elements.push(<div key="chunks-retrieved" className="text-xs">Chunks Retrieved: {data.chunksRetrieved}</div>);
  }
  if (data.avgScore !== undefined) {
    elements.push(<div key="avg-score" className="text-xs">Avg Score: {data.avgScore}</div>);
  }
  if (data.avgSemantic !== undefined) {
    elements.push(<div key="avg-semantic" className="text-xs">Avg Semantic: {data.avgSemantic}</div>);
  }
  if (data.avgKeyword !== undefined) {
    elements.push(<div key="avg-keyword" className="text-xs">Avg Keyword: {data.avgKeyword}</div>);
  }
  if (data.avgRecency !== undefined) {
    elements.push(<div key="avg-recency" className="text-xs">Avg Recency: {data.avgRecency}</div>);
  }
  if (data.tokens !== undefined) {
    elements.push(<div key="tokens" className="text-xs">Tokens: {data.tokens}</div>);
  }
  if (data.chunks !== undefined) {
    elements.push(<div key="chunks" className="text-xs">Chunks: {JSON.stringify(data.chunks, null, 2)}</div>);
  }
  if (data.files !== undefined) {
    elements.push(<div key="files" className="text-xs">Files: {JSON.stringify(data.files, null, 2)}</div>);
  }
  if (data.sources !== undefined) {
    elements.push(<div key="sources" className="text-xs">Sources: {data.sources.length} items</div>);
  }
  if (data.fullDimensions !== undefined || data.smallDimensions !== undefined) {
    elements.push(<div key="dims" className="text-xs">Embeddings: Full={data.fullDimensions || 'N/A'}, Small={data.smallDimensions || 'N/A'}</div>);
  }
  if (data.contextLength !== undefined) {
    elements.push(<div key="ctxlen" className="text-xs">Context Length: {data.contextLength} chars</div>);
  }
  if (data.responseLength !== undefined) {
    elements.push(<div key="resplen" className="text-xs">Response Length: {data.responseLength} chars</div>);
  }
  if (data.tokenEstimate !== undefined) {
    elements.push(<div key="tokenest" className="text-xs">Token Estimate: {data.tokenEstimate}</div>);
  }

  // If no special formatting, show remaining keys
  if (elements.length === 0) {
    return <pre className="text-xs overflow-x-auto">{JSON.stringify(data, null, 2)}</pre>;
  }

  return <div className="space-y-1">{elements}</div>;
};

export const RAGDebugPanel: React.FC<RAGDebugPanelProps> = ({ strategyId }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const logs = PerformanceTrackingService.getDebugLogs(strategyId);

  const getLevelColor = (level: DebugLog['level']) => {
    switch (level) {
      case 'success': return 'text-green-600 bg-green-50';
      case 'error': return 'text-red-600 bg-red-50';
      case 'warn': return 'text-yellow-600 bg-yellow-50';
      default: return 'text-blue-600 bg-blue-50';
    }
  };

  return (
    <div className="border-t border-gray-200 bg-gray-50">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full px-4 py-2 flex items-center justify-between hover:bg-gray-100 transition-colors"
      >
        <span className="text-sm font-medium text-gray-700">
          Debug Logs ({logs.length})
        </span>
        {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </button>

      {isExpanded && (
        <div className="px-4 py-2 max-h-64 overflow-y-auto space-y-2">
          {logs.map((log, idx) => (
            <div key={idx} className={`p-2 rounded text-xs ${getLevelColor(log.level)}`}>
              <div className="flex items-start justify-between">
                <span className="font-semibold uppercase">{log.level}</span>
                <span className="text-gray-500">
                  {log.timestamp.toLocaleTimeString()}
                </span>
              </div>
              <p className="mt-1">{log.message}</p>
              {log.data && (
                <div className="mt-2 space-y-1">
                  {formatDebugData(log.data)}
                </div>
              )}
            </div>
          ))}
          {logs.length === 0 && (
            <p className="text-sm text-gray-500 text-center py-4">
              No logs yet
            </p>
          )}
        </div>
      )}
    </div>
  );
};

