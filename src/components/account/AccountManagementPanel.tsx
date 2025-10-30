import React, { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useProject } from '../../contexts/ProjectContext';
import type { ProjectMemberWithProfile, ProjectRole } from '../../services/ProjectMemberService';
import { ProjectMemberService } from '../../services/ProjectMemberService';
import { AgentManagementPanel } from '../agents/AgentManagementPanel';
import { BatchProcessingComponent } from '../BatchProcessingComponent';
import { UsageGuidelinesTab } from './UsageGuidelinesTab';

interface AccountManagementPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AccountManagementPanel: React.FC<AccountManagementPanelProps> = ({
  isOpen,
  onClose
}) => {
  const { user } = useAuth();
  const { currentProject } = useProject();
  const [activeTab, setActiveTab] = useState<'members' | 'settings' | 'integrations' | 'agents' | 'batch' | 'guidelines'>('members');
  const [members, setMembers] = useState<ProjectMemberWithProfile[]>([]);
  const [loading, setLoading] = useState(false);

  if (!isOpen || !currentProject) return null;

  const isOwner = currentProject.is_owner;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl h-[80vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              Account & Project Management
            </h2>
            <p className="text-gray-600 mt-1">
              {currentProject.name} • {isOwner ? 'Owner' : 'Member'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-200">
          <button
            onClick={() => setActiveTab('members')}
            className={`px-6 py-4 font-medium text-sm transition-colors ${activeTab === 'members'
              ? 'text-blue-600 border-b-2 border-blue-600'
              : 'text-gray-500 hover:text-gray-700'
              }`}
          >
            <div className="flex items-center">
              <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
              </svg>
              Team Members
            </div>
          </button>

          {isOwner && (
            <>
              <button
                onClick={() => setActiveTab('settings')}
                className={`px-6 py-4 font-medium text-sm transition-colors ${activeTab === 'settings'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-500 hover:text-gray-700'
                  }`}
              >
                <div className="flex items-center">
                  <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  Project Settings
                </div>
              </button>

              <button
                onClick={() => setActiveTab('agents')}
                className={`px-6 py-4 font-medium text-sm transition-colors ${activeTab === 'agents'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-500 hover:text-gray-700'
                  }`}
              >
                <div className="flex items-center">
                  <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                  AI Agents
                </div>
              </button>

              <button
                onClick={() => setActiveTab('integrations')}
                className={`px-6 py-4 font-medium text-sm transition-colors ${activeTab === 'integrations'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-500 hover:text-gray-700'
                  }`}
              >
                <div className="flex items-center">
                  <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                  </svg>
                  Integrations
                </div>
              </button>

              <button
                onClick={() => setActiveTab('batch')}
                className={`px-6 py-4 font-medium text-sm transition-colors ${activeTab === 'batch'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-500 hover:text-gray-700'
                  }`}
              >
                <div className="flex items-center">
                  <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                  Batch Processing
                </div>
              </button>

              <button
                onClick={() => setActiveTab('guidelines')}
                className={`px-6 py-4 font-medium text-sm transition-colors ${activeTab === 'guidelines'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-500 hover:text-gray-700'
                  }`}
              >
                <div className="flex items-center">
                  <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  Usage Guidelines
                </div>
              </button>
            </>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {activeTab === 'members' && (
            <MembersTab
              projectId={currentProject.id}
              isOwner={isOwner}
              members={members}
              setMembers={setMembers}
              loading={loading}
              setLoading={setLoading}
            />
          )}

          {activeTab === 'settings' && isOwner && (
            <SettingsTab projectId={currentProject.id} />
          )}

          {activeTab === 'agents' && isOwner && (
            <AgentManagementPanel
              projectId={currentProject.id}
              currentUserId={user?.id || ''}
              isOwner={isOwner}
            />
          )}

          {activeTab === 'integrations' && isOwner && (
            <IntegrationsTab projectId={currentProject.id} />
          )}

          {activeTab === 'batch' && isOwner && (
            <BatchProcessingComponent projectId={currentProject.id} />
          )}

          {activeTab === 'guidelines' && isOwner && (
            <UsageGuidelinesTab projectId={currentProject.id} />
          )}
        </div>
      </div>
    </div>
  );
};

// Members Tab Component
const MembersTab: React.FC<{
  projectId: string;
  isOwner: boolean;
  members: ProjectMemberWithProfile[];
  setMembers: (members: ProjectMemberWithProfile[]) => void;
  loading: boolean;
  setLoading: (loading: boolean) => void;
}> = ({ projectId, isOwner, members, setMembers, loading, setLoading }) => {
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showAddUserModal, setShowAddUserModal] = useState(false);

  // Load project members when component mounts
  useEffect(() => {
    loadProjectMembers();
  }, [projectId]);

  const loadProjectMembers = async () => {
    setLoading(true);
    try {
      const projectMembers = await ProjectMemberService.getProjectMembers(projectId);
      setMembers(projectMembers);
    } catch (error) {
      console.error('Error loading project members:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 h-full flex flex-col">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900">Team Members</h3>
        {isOwner && (
          <div className="flex space-x-2">
            <button
              onClick={() => setShowAddUserModal(true)}
              className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors flex items-center"
            >
              <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
              </svg>
              Add User
            </button>
            <button
              onClick={() => setShowInviteModal(true)}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center"
            >
              <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              Invite Member
            </button>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center h-32">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : (
          <div className="space-y-4">
            {members.map((member) => (
              <MemberCard
                key={member.id}
                member={member}
                isOwner={isOwner}
                onRoleChange={() => {
                  // TODO: Implement role change
                }}
                onRemove={() => {
                  // TODO: Implement member removal
                }}
              />
            ))}
          </div>
        )}
      </div>

      {showInviteModal && (
        <InviteMemberModal
          projectId={projectId}
          onClose={() => setShowInviteModal(false)}
          onInvite={() => {
            // TODO: Handle invitation success
            setShowInviteModal(false);
          }}
        />
      )}

      {showAddUserModal && (
        <AddUserModal
          projectId={projectId}
          onClose={() => setShowAddUserModal(false)}
          onAddUser={() => {
            // Reload the members list to get the complete data
            loadProjectMembers();
            setShowAddUserModal(false);
          }}
        />
      )}
    </div>
  );
};

// Member Card Component
const MemberCard: React.FC<{
  member: ProjectMemberWithProfile;
  isOwner: boolean;
  onRoleChange: (newRole: ProjectRole) => void;
  onRemove: () => void;
}> = ({ member, isOwner, onRoleChange, onRemove }) => {
  const getRoleColor = (role: ProjectRole) => {
    switch (role) {
      case 'owner': return 'bg-purple-100 text-purple-800';
      case 'team_member': return 'bg-blue-100 text-blue-800';
      case 'viewer': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="bg-gray-50 rounded-lg p-4 flex items-center justify-between">
      <div className="flex items-center">
        <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center mr-4">
          {member.profile.avatar_url ? (
            <img
              src={member.profile.avatar_url}
              alt={member.profile.full_name || 'User'}
              className="w-10 h-10 rounded-full"
            />
          ) : (
            <span className="text-gray-600 font-medium">
              {member.profile.full_name?.charAt(0) || member.profile.username?.charAt(0) || '?'}
            </span>
          )}
        </div>
        <div>
          <h4 className="font-medium text-gray-900">
            {member.profile.full_name || member.profile.username || 'Unknown User'}
          </h4>
          <p className="text-sm text-gray-500">{member.profile.email}</p>
          <p className="text-xs text-gray-400">
            Joined {new Date(member.joined_at).toLocaleDateString()}
          </p>
        </div>
      </div>

      <div className="flex items-center space-x-3">
        <span className={`px-3 py-1 rounded-full text-xs font-medium ${getRoleColor(member.role)}`}>
          {member.role.replace('_', ' ').toUpperCase()}
        </span>

        {isOwner && member.role !== 'owner' && (
          <div className="flex items-center space-x-2">
            <select
              value={member.role}
              onChange={(e) => onRoleChange(e.target.value as ProjectRole)}
              className="text-sm border border-gray-300 rounded px-2 py-1"
            >
              <option value="team_member">Team Member</option>
              <option value="viewer">Viewer</option>
            </select>

            <button
              onClick={onRemove}
              className="text-red-600 hover:text-red-800 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

// Invite Member Modal Component
const InviteMemberModal: React.FC<{
  projectId: string;
  onClose: () => void;
  onInvite: (invitation: any) => void;
}> = ({ projectId, onClose, onInvite }) => {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<ProjectRole>('team_member');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleInvite = async () => {
    if (!email) return;

    setLoading(true);
    try {
      // TODO: Implement inviteMember method in ProjectMemberService
      // const invitation = await ProjectMemberService.inviteMember(
      //   projectId,
      //   email,
      //   role,
      //   message
      // );
      const invitation = { id: 'temp', projectId, email, role, message };
      onInvite(invitation);
    } catch (error) {
      console.error('Failed to send invitation:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-60">
      <div className="bg-white rounded-lg p-6 w-full max-w-md">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Invite Team Member</h3>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="colleague@example.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Role
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as ProjectRole)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="team_member">Team Member</option>
              <option value="viewer">Viewer</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Personal Message (Optional)
            </label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows={3}
              placeholder="Add a personal message to your invitation..."
            />
          </div>
        </div>

        <div className="flex justify-end space-x-3 mt-6">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleInvite}
            disabled={loading || !email}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? 'Sending...' : 'Send Invitation'}
          </button>
        </div>
      </div>
    </div>
  );
};

// Settings Tab Component
const SettingsTab: React.FC<{ projectId: string }> = ({ projectId }) => {
  const [settings, setSettings] = useState({
    mission_statement: '',
    high_level_goals: [''],
    allow_member_invites: true,
    require_approval_for_joins: false,
    allow_google_integration: true,
    canvas_snapshot_public: false,
    max_team_members: 50,
    max_viewers: 100
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadSettings();
  }, [projectId]);

  const loadSettings = async () => {
    setLoading(true);
    try {
      const projectSettings = await ProjectMemberService.getProjectSettings(projectId);
      setSettings({
        mission_statement: projectSettings.mission_statement || '',
        high_level_goals: projectSettings.high_level_goals || [''],
        allow_member_invites: projectSettings.allow_member_invites,
        require_approval_for_joins: projectSettings.require_approval_for_joins,
        allow_google_integration: projectSettings.allow_google_integration,
        canvas_snapshot_public: projectSettings.canvas_snapshot_public,
        max_team_members: projectSettings.max_team_members,
        max_viewers: projectSettings.max_viewers
      });
    } catch (error) {
      console.error('Error loading settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await ProjectMemberService.updateProjectSettings(projectId, {
        mission_statement: settings.mission_statement,
        high_level_goals: settings.high_level_goals.filter(goal => goal.trim()),
        allow_member_invites: settings.allow_member_invites,
        require_approval_for_joins: settings.require_approval_for_joins,
        allow_google_integration: settings.allow_google_integration,
        canvas_snapshot_public: settings.canvas_snapshot_public,
        max_team_members: settings.max_team_members,
        max_viewers: settings.max_viewers
      });
      alert('Settings saved successfully!');
    } catch (error) {
      console.error('Error saving settings:', error);
      alert('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const addGoal = () => {
    setSettings(prev => ({
      ...prev,
      high_level_goals: [...prev.high_level_goals, '']
    }));
  };

  const updateGoal = (index: number, value: string) => {
    setSettings(prev => ({
      ...prev,
      high_level_goals: prev.high_level_goals.map((goal, i) => i === index ? value : goal)
    }));
  };

  const removeGoal = (index: number) => {
    setSettings(prev => ({
      ...prev,
      high_level_goals: prev.high_level_goals.filter((_, i) => i !== index)
    }));
  };

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900">Project Settings</h3>
        <button
          onClick={handleSave}
          disabled={saving}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
        >
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>

      <div className="space-y-6">
        {/* Mission Statement */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Mission Statement
          </label>
          <textarea
            value={settings.mission_statement}
            onChange={(e) => setSettings(prev => ({ ...prev, mission_statement: e.target.value }))}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            rows={4}
            placeholder="Describe the mission and purpose of this project..."
          />
        </div>

        {/* High Level Goals */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            High Level Goals
          </label>
          <div className="space-y-2">
            {settings.high_level_goals.map((goal, index) => (
              <div key={index} className="flex items-center space-x-2">
                <input
                  type="text"
                  value={goal}
                  onChange={(e) => updateGoal(index, e.target.value)}
                  className="flex-1 border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder={`Goal ${index + 1}...`}
                />
                {settings.high_level_goals.length > 1 && (
                  <button
                    onClick={() => removeGoal(index)}
                    className="text-red-600 hover:text-red-800 transition-colors"
                  >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>
            ))}
            <button
              onClick={addGoal}
              className="text-blue-600 hover:text-blue-800 text-sm font-medium transition-colors"
            >
              + Add Goal
            </button>
          </div>
        </div>

        {/* Other Settings */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={settings.allow_member_invites}
                onChange={(e) => setSettings(prev => ({ ...prev, allow_member_invites: e.target.checked }))}
                className="mr-2"
              />
              <span className="text-sm text-gray-700">Allow member invites</span>
            </label>
          </div>

          <div>
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={settings.require_approval_for_joins}
                onChange={(e) => setSettings(prev => ({ ...prev, require_approval_for_joins: e.target.checked }))}
                className="mr-2"
              />
              <span className="text-sm text-gray-700">Require approval for joins</span>
            </label>
          </div>

          <div>
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={settings.allow_google_integration}
                onChange={(e) => setSettings(prev => ({ ...prev, allow_google_integration: e.target.checked }))}
                className="mr-2"
              />
              <span className="text-sm text-gray-700">Allow Google integration</span>
            </label>
          </div>

          <div>
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={settings.canvas_snapshot_public}
                onChange={(e) => setSettings(prev => ({ ...prev, canvas_snapshot_public: e.target.checked }))}
                className="mr-2"
              />
              <span className="text-sm text-gray-700">Make canvas snapshot public</span>
            </label>
          </div>
        </div>

        {/* Limits */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Max Team Members
            </label>
            <input
              type="number"
              value={settings.max_team_members}
              onChange={(e) => setSettings(prev => ({ ...prev, max_team_members: parseInt(e.target.value) || 50 }))}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              min="1"
              max="1000"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Max Viewers
            </label>
            <input
              type="number"
              value={settings.max_viewers}
              onChange={(e) => setSettings(prev => ({ ...prev, max_viewers: parseInt(e.target.value) || 100 }))}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              min="1"
              max="1000"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

// Add User Modal Component
const AddUserModal: React.FC<{
  projectId: string;
  onClose: () => void;
  onAddUser: (member: ProjectMemberWithProfile) => void;
}> = ({ projectId, onClose, onAddUser }) => {
  const { user } = useAuth();
  const [users, setUsers] = useState<Array<{
    id: string;
    username: string | null;
    full_name: string | null;
    avatar_url?: string | null;
    email: string;
  }>>([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [role, setRole] = useState<ProjectRole>('team_member');
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const registeredUsers = await ProjectMemberService.getAllRegisteredUsers();
      setUsers(registeredUsers);
    } catch (error) {
      console.error('Error loading users:', error);
      alert('Failed to load registered users');
    } finally {
      setLoading(false);
    }
  };

  const handleAddUser = async () => {
    if (!selectedUserId || !user) return;

    setAdding(true);
    try {
      const newMember = await ProjectMemberService.addUserToProject(
        projectId,
        selectedUserId,
        role,
        user.id // Use actual current user ID
      );
      onAddUser(newMember);
    } catch (error) {
      console.error('Error adding user:', error);
      alert('Failed to add user to project');
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-60">
      <div className="bg-white rounded-lg p-6 w-full max-w-md">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Add Registered User</h3>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Select User
              </label>
              <select
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Choose a user...</option>
                {users.map(user => (
                  <option key={user.id} value={user.id}>
                    {user.full_name || user.username} ({user.email})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Role
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as ProjectRole)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="team_member">Team Member</option>
                <option value="viewer">Viewer</option>
              </select>
            </div>
          </div>
        )}

        <div className="flex justify-end space-x-3 mt-6">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleAddUser}
            disabled={adding || !selectedUserId || loading || !user}
            className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {adding ? 'Adding...' : 'Add User'}
          </button>
        </div>
      </div>
    </div>
  );
};

// Integrations Tab Component
const IntegrationsTab: React.FC<{ projectId: string }> = () => {
  return (
    <div className="p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Integrations</h3>
      <p className="text-gray-600">Google integration panel coming soon...</p>
    </div>
  );
};
