import { AlertCircle, Check, Edit3, X } from 'lucide-react';
import React, { useState } from 'react';
import { CapturedData } from '../../types/qna-bootstrap';

interface DataConfirmationCardProps {
  field: keyof CapturedData;
  value: any;
  confidence: number;
  onConfirm: () => void;
  onEdit: (newValue: any) => void;
  onReject: () => void;
  className?: string;
}

export const DataConfirmationCard: React.FC<DataConfirmationCardProps> = ({
  field,
  value,
  confidence,
  onConfirm,
  onEdit,
  onReject,
  className = ''
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(
    Array.isArray(value) ? value.join(', ') : String(value)
  );

  const fieldLabels: Record<keyof CapturedData, string> = {
    projectName: 'Project Name',
    projectDescription: 'Project Description',
    coreFeatures: 'Core Features',
    targetAudience: 'Target Audience',
    technicalRequirements: 'Technical Requirements',
    timeline: 'Timeline',
    budget: 'Budget',
    successMetrics: 'Success Metrics'
  };

  const fieldLabel = fieldLabels[field];

  const handleEdit = () => {
    if (isEditing) {
      // Save the edit
      let processedValue: any = editValue.trim();

      // Handle array fields
      if (field === 'coreFeatures' || field === 'technicalRequirements' || field === 'successMetrics') {
        processedValue = editValue.split(',').map(item => item.trim()).filter(item => item.length > 0);
      }

      onEdit(processedValue);
      setIsEditing(false);
    } else {
      setIsEditing(true);
    }
  };

  const handleCancel = () => {
    setEditValue(Array.isArray(value) ? value.join(', ') : String(value));
    setIsEditing(false);
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.9) return 'text-green-600';
    if (confidence >= 0.7) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getConfidenceIcon = (confidence: number) => {
    if (confidence >= 0.9) return '✓';
    if (confidence >= 0.7) return '⚠';
    return '⚠';
  };

  return (
    <div className={`bg-blue-50 border border-blue-200 rounded-lg p-4 mb-3 animate-in slide-in-from-top-2 duration-300 ${className}`}>
      <div className="flex items-start space-x-3">
        <div className="flex-shrink-0">
          <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
            <span className="text-blue-600 text-sm font-medium">
              {getConfidenceIcon(confidence)}
            </span>
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-sm font-medium text-blue-900">
              {fieldLabel}
            </h4>
            <div className={`text-xs font-medium ${getConfidenceColor(confidence)}`}>
              {Math.round(confidence * 100)}% confident
            </div>
          </div>

          {isEditing ? (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-blue-700 mb-1">
                  Edit {fieldLabel}:
                </label>
                {field === 'coreFeatures' || field === 'technicalRequirements' || field === 'successMetrics' ? (
                  <textarea
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    placeholder={`Enter ${fieldLabel.toLowerCase()}, separated by commas`}
                    className="w-full px-3 py-2 text-sm border border-blue-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    rows={3}
                  />
                ) : (
                  <input
                    type="text"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    placeholder={`Enter ${fieldLabel.toLowerCase()}`}
                    className="w-full px-3 py-2 text-sm border border-blue-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                )}
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={handleEdit}
                  className="px-3 py-1.5 bg-blue-600 text-white text-xs font-medium rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1 transition-colors"
                >
                  <Check className="h-3 w-3 mr-1" />
                  Save
                </button>
                <button
                  onClick={handleCancel}
                  className="px-3 py-1.5 bg-gray-200 text-gray-700 text-xs font-medium rounded-md hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-1 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="text-sm text-blue-800">
                {Array.isArray(value) ? (
                  <div>
                    <div className="font-medium mb-1">Captured:</div>
                    <ul className="list-disc list-inside space-y-1">
                      {value.map((item, index) => (
                        <li key={index} className="text-blue-700">{item}</li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <div>
                    <div className="font-medium mb-1">Captured:</div>
                    <div className="text-blue-700 bg-blue-100 px-2 py-1 rounded text-sm">
                      "{value}"
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={onConfirm}
                  className="px-3 py-1.5 bg-green-600 text-white text-xs font-medium rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-1 transition-colors flex items-center"
                >
                  <Check className="h-3 w-3 mr-1" />
                  Yes, correct
                </button>
                <button
                  onClick={handleEdit}
                  className="px-3 py-1.5 bg-blue-600 text-white text-xs font-medium rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1 transition-colors flex items-center"
                >
                  <Edit3 className="h-3 w-3 mr-1" />
                  Edit
                </button>
                <button
                  onClick={onReject}
                  className="px-3 py-1.5 bg-red-600 text-white text-xs font-medium rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-1 transition-colors flex items-center"
                >
                  <X className="h-3 w-3 mr-1" />
                  No, wrong
                </button>
              </div>
            </div>
          )}

          {confidence < 0.8 && (
            <div className="mt-2 flex items-center text-xs text-yellow-700">
              <AlertCircle className="h-3 w-3 mr-1" />
              <span>I'm not completely sure about this. Please verify or edit if needed.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};



