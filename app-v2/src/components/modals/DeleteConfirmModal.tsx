import { AlertTriangle, X } from 'lucide-react';
import React, { useState } from 'react';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

interface DeleteConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
  title: string;
  description: string;
  confirmText?: string;
  itemName?: string;
}

export const DeleteConfirmModal: React.FC<DeleteConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmText = 'Delete',
  itemName,
}) => {
  const [loading, setLoading] = useState(false);

  const handleConfirm = async () => {
    setLoading(true);
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      console.error('Delete failed:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="sm">
      <div className="flex items-start space-x-4 mb-6">
        <div className="flex-shrink-0 w-12 h-12 rounded-full bg-danger/20 flex items-center justify-center">
          <AlertTriangle className="w-6 h-6 text-danger" />
        </div>
        <div className="flex-1">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-xl font-semibold text-text">{title}</h2>
            <button
              onClick={onClose}
              disabled={loading}
              className="text-textMuted hover:text-text transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <p className="text-textMuted">{description}</p>
          {itemName && (
            <p className="mt-3 px-3 py-2 bg-surface-2 rounded-md text-sm font-mono text-text">
              {itemName}
            </p>
          )}
        </div>
      </div>

      <div className="flex justify-end space-x-3">
        <Button
          type="button"
          variant="secondary"
          onClick={onClose}
          disabled={loading}
        >
          Cancel
        </Button>
        <Button
          type="button"
          variant="danger"
          onClick={handleConfirm}
          disabled={loading}
        >
          {loading ? 'Deleting...' : confirmText}
        </Button>
      </div>
    </Modal>
  );
};

