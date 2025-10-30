import { Upload } from 'lucide-react';
import React, { useCallback } from 'react';

interface Props {
  onFileUpload: (file: File) => void;
  maxFiles?: number;
  currentFileCount: number;
  acceptedTypes?: string[];
}

export const FileUploadZone: React.FC<Props> = ({
  onFileUpload,
  maxFiles = 10,
  currentFileCount,
  acceptedTypes = ['.txt', '.md']
}) => {
  const [isDragging, setIsDragging] = React.useState(false);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    if (currentFileCount >= maxFiles) {
      alert(`Maximum ${maxFiles} files allowed.`);
      return;
    }

    const files = Array.from(e.dataTransfer.files);
    const validFiles = files.filter(file => {
      const ext = '.' + file.name.split('.').pop()?.toLowerCase();
      return acceptedTypes.includes(ext);
    });

    if (validFiles.length !== files.length) {
      alert(`Only ${acceptedTypes.join(', ')} files are accepted.`);
    }

    validFiles.forEach(file => {
      if (currentFileCount < maxFiles) {
        onFileUpload(file);
      }
    });
  }, [currentFileCount, maxFiles, onFileUpload, acceptedTypes]);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);

    if (currentFileCount + files.length > maxFiles) {
      alert(`Maximum ${maxFiles} files allowed. You can upload ${maxFiles - currentFileCount} more.`);
      return;
    }

    files.forEach(file => {
      const ext = '.' + file.name.split('.').pop()?.toLowerCase();
      if (acceptedTypes.includes(ext)) {
        onFileUpload(file);
      } else {
        alert(`File ${file.name} is not accepted. Only ${acceptedTypes.join(', ')} files are allowed.`);
      }
    });

    // Reset input
    e.target.value = '';
  }, [currentFileCount, maxFiles, onFileUpload, acceptedTypes]);

  const canUpload = currentFileCount < maxFiles;

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${isDragging
        ? 'border-blue-500 bg-blue-50'
        : canUpload
          ? 'border-gray-300 bg-gray-50 hover:border-blue-400 hover:bg-blue-50'
          : 'border-gray-200 bg-gray-100 opacity-50 cursor-not-allowed'
        }`}
    >
      <input
        type="file"
        id="file-upload"
        className="hidden"
        accept={acceptedTypes.join(',')}
        onChange={handleFileInput}
        disabled={!canUpload}
        multiple
      />
      <label
        htmlFor="file-upload"
        className={`cursor-pointer flex flex-col items-center space-y-2 ${!canUpload ? 'cursor-not-allowed' : ''
          }`}
      >
        <Upload className={`w-8 h-8 ${canUpload ? 'text-gray-400' : 'text-gray-300'}`} />
        {canUpload ? (
          <>
            <span className="text-sm font-medium text-gray-700">
              Drag & drop files here or click to browse
            </span>
            <span className="text-xs text-gray-500">
              {acceptedTypes.join(', ')} files only. {currentFileCount}/{maxFiles} files uploaded.
            </span>
          </>
        ) : (
          <>
            <span className="text-sm font-medium text-gray-500">
              Maximum {maxFiles} files reached
            </span>
            <span className="text-xs text-gray-400">
              Remove files to upload more
            </span>
          </>
        )}
      </label>
    </div>
  );
};


