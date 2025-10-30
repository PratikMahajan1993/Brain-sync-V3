/**
 * Diff Viewer Component
 * Displays side-by-side or unified diff between two text versions
 */

import React, { useMemo, useState } from 'react';

interface DiffLine {
  type: 'added' | 'removed' | 'unchanged';
  content: string;
  lineNumber?: number;
}

interface DiffViewerProps {
  original: string;
  modified: string;
  originalTitle: string;
  modifiedTitle: string;
  mode?: 'side-by-side' | 'unified';
}

export const DiffViewer: React.FC<DiffViewerProps> = ({
  original,
  modified,
  originalTitle,
  modifiedTitle,
  mode = 'side-by-side'
}) => {
  const [viewMode, setViewMode] = useState<'side-by-side' | 'unified'>(mode);

  const diff = useMemo(() => {
    return computeDiff(original, modified);
  }, [original, modified]);

  const computeDiff = (original: string, modified: string): DiffLine[] => {
    const originalLines = original.split('\n');
    const modifiedLines = modified.split('\n');

    // Simple line-by-line diff algorithm
    const diff: DiffLine[] = [];
    let i = 0, j = 0;

    while (i < originalLines.length || j < modifiedLines.length) {
      if (i >= originalLines.length) {
        // Only modified lines left
        diff.push({
          type: 'added',
          content: modifiedLines[j],
          lineNumber: j + 1
        });
        j++;
      } else if (j >= modifiedLines.length) {
        // Only original lines left
        diff.push({
          type: 'removed',
          content: originalLines[i],
          lineNumber: i + 1
        });
        i++;
      } else if (originalLines[i] === modifiedLines[j]) {
        // Lines are the same
        diff.push({
          type: 'unchanged',
          content: originalLines[i],
          lineNumber: i + 1
        });
        i++;
        j++;
      } else {
        // Lines are different - check if it's an addition or deletion
        const nextOriginalMatch = modifiedLines.slice(j + 1).indexOf(originalLines[i]);
        const nextModifiedMatch = originalLines.slice(i + 1).indexOf(modifiedLines[j]);

        if (nextOriginalMatch !== -1 && nextOriginalMatch < nextModifiedMatch) {
          // This is an addition
          diff.push({
            type: 'added',
            content: modifiedLines[j],
            lineNumber: j + 1
          });
          j++;
        } else {
          // This is a deletion
          diff.push({
            type: 'removed',
            content: originalLines[i],
            lineNumber: i + 1
          });
          i++;
        }
      }
    }

    return diff;
  };

  const renderSideBySide = () => {
    const originalLines: DiffLine[] = [];
    const modifiedLines: DiffLine[] = [];

    diff.forEach((line, index) => {
      if (line.type === 'added') {
        originalLines.push({ type: 'unchanged', content: '', lineNumber: 0 });
        modifiedLines.push(line);
      } else if (line.type === 'removed') {
        originalLines.push(line);
        modifiedLines.push({ type: 'unchanged', content: '', lineNumber: 0 });
      } else {
        originalLines.push(line);
        modifiedLines.push(line);
      }
    });

    return (
      <div className="flex h-full">
        <div className="flex-1 border-r">
          <div className="bg-gray-100 p-2 font-medium text-sm border-b">
            {originalTitle}
          </div>
          <div className="overflow-auto h-full">
            {originalLines.map((line, index) => (
              <div
                key={index}
                className={`p-1 text-sm font-mono ${line.type === 'removed'
                    ? 'bg-red-100 text-red-800'
                    : 'bg-white'
                  }`}
              >
                <span className="text-gray-500 w-8 inline-block">
                  {line.lineNumber || ''}
                </span>
                <span className="whitespace-pre-wrap">{line.content}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex-1">
          <div className="bg-gray-100 p-2 font-medium text-sm border-b">
            {modifiedTitle}
          </div>
          <div className="overflow-auto h-full">
            {modifiedLines.map((line, index) => (
              <div
                key={index}
                className={`p-1 text-sm font-mono ${line.type === 'added'
                    ? 'bg-green-100 text-green-800'
                    : 'bg-white'
                  }`}
              >
                <span className="text-gray-500 w-8 inline-block">
                  {line.lineNumber || ''}
                </span>
                <span className="whitespace-pre-wrap">{line.content}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderUnified = () => {
    return (
      <div className="h-full overflow-auto">
        {diff.map((line, index) => (
          <div
            key={index}
            className={`p-1 text-sm font-mono ${line.type === 'added'
                ? 'bg-green-100 text-green-800'
                : line.type === 'removed'
                  ? 'bg-red-100 text-red-800'
                  : 'bg-white'
              }`}
          >
            <span className="text-gray-500 w-8 inline-block">
              {line.type === 'added' ? '+' : line.type === 'removed' ? '-' : ' '}
            </span>
            <span className="whitespace-pre-wrap">{line.content}</span>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="h-full flex flex-col">
      {/* Controls */}
      <div className="flex items-center justify-between p-2 border-b bg-gray-50">
        <div className="flex space-x-2">
          <button
            onClick={() => setViewMode('side-by-side')}
            className={`px-3 py-1 text-sm rounded ${viewMode === 'side-by-side'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 text-gray-700'
              }`}
          >
            Side by Side
          </button>
          <button
            onClick={() => setViewMode('unified')}
            className={`px-3 py-1 text-sm rounded ${viewMode === 'unified'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 text-gray-700'
              }`}
          >
            Unified
          </button>
        </div>

        <div className="text-sm text-gray-600">
          {diff.filter(l => l.type === 'added').length} additions,{' '}
          {diff.filter(l => l.type === 'removed').length} deletions
        </div>
      </div>

      {/* Diff Content */}
      <div className="flex-1">
        {viewMode === 'side-by-side' ? renderSideBySide() : renderUnified()}
      </div>
    </div>
  );
};
