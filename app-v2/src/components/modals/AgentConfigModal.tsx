import { X } from 'lucide-react';
import React, { useState } from 'react';
import { useAgentStore } from '../../stores/useAgentStore';
import { useAuthStore } from '../../stores/useAuthStore';
import { useToastStore } from '../../stores/useToastStore';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Label } from '../ui/Label';
import { Modal } from '../ui/Modal';
import { Select } from '../ui/Select';
import { Textarea } from '../ui/Textarea';

interface AgentConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  agentId?: string; // If editing existing agent
}

const AGENT_ROLES = [
  { value: 'researcher', label: 'Researcher' },
  { value: 'analyst', label: 'Analyst' },
  { value: 'writer', label: 'Writer' },
  { value: 'coder', label: 'Coder' },
  { value: 'designer', label: 'Designer' },
  { value: 'custom', label: 'Custom' },
];

export const AgentConfigModal: React.FC<AgentConfigModalProps> = ({
  isOpen,
  onClose,
  projectId,
  agentId,
}) => {
  const [name, setName] = useState('');
  const [role, setRole] = useState('researcher');
  const [description, setDescription] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [loading, setLoading] = useState(false);
  const { createAgent } = useAgentStore();
  const { addToast } = useToastStore();
  const { user } = useAuthStore();

  const isEditing = !!agentId;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      addToast('Agent name is required', 'error');
      return;
    }

    if (!user) {
      addToast('You must be signed in to create an agent', 'error');
      return;
    }

    setLoading(true);
    try {
      if (isEditing) {
        // TODO: Wire to AgentService.updateAgent()
        addToast('Agent update coming soon!', 'info');
      } else {
        await createAgent(projectId, user.id, {
          name: name.trim(),
          description: description.trim() || undefined,
          provider: 'gemini',
          model: 'gemini-2.0-flash-exp',
          apiKey: apiKey.trim() || undefined,
          systemPrompt: `You are a ${role} AI assistant specialized in ${name}.`,
        });

        addToast('Agent created successfully!', 'success');
      }

      // Close modal and reset form
      handleClose();
    } catch (err) {
      const message = err instanceof Error ? err.message : `Failed to ${isEditing ? 'update' : 'create'} agent`;
      addToast(message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (!loading) {
      setName('');
      setRole('researcher');
      setDescription('');
      setApiKey('');
      onClose();
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="md">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-text">
          {isEditing ? 'Edit AI Agent' : 'Create New AI Agent'}
        </h2>
        <button
          onClick={handleClose}
          disabled={loading}
          className="text-textMuted hover:text-text transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label htmlFor="agent-name">Agent Name *</Label>
          <Input
            id="agent-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Research Assistant"
            disabled={loading}
            autoFocus
          />
        </div>

        <div>
          <Label htmlFor="agent-role">Role *</Label>
          <Select
            id="agent-role"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            options={AGENT_ROLES}
            disabled={loading}
          />
        </div>

        <div>
          <Label htmlFor="agent-description">Description</Label>
          <Textarea
            id="agent-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what this agent specializes in..."
            rows={3}
            disabled={loading}
          />
        </div>

        <div>
          <Label htmlFor="agent-api-key">API Key (Optional)</Label>
          <Input
            id="agent-api-key"
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="sk-..."
            disabled={loading}
          />
          <p className="text-xs text-textMuted mt-1">
            Leave empty to use project default. API keys are encrypted.
          </p>
        </div>

        <div className="flex justify-end space-x-3 pt-4">
          <Button
            type="button"
            variant="secondary"
            onClick={handleClose}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={loading || !name.trim()}
          >
            {loading ? (isEditing ? 'Updating...' : 'Creating...') : (isEditing ? 'Update Agent' : 'Create Agent')}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

