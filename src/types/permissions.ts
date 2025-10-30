// Enhanced permission system for Brain Sync

export type ProjectRole = 'owner' | 'team_member' | 'viewer';

export interface Permission {
  id: string;
  name: string;
  description: string;
  category: 'canvas' | 'ai_specialists' | 'knowledge_files' | 'members' | 'project_settings' | 'analytics';
}

export interface RolePermissions {
  role: ProjectRole;
  permissions: {
    canvas: 'full' | 'edit' | 'read_only' | 'none';
    ai_specialists: 'manage' | 'chat' | 'view' | 'none';
    knowledge_files: 'manage' | 'view' | 'none';
    members: 'manage' | 'invite' | 'view' | 'none';
    project_settings: 'manage' | 'view' | 'none';
    analytics: 'full' | 'basic' | 'none';
    chat: 'full' | 'team' | 'none';
  };
  canInviteMembers: boolean;
  canDeleteProject: boolean;
  canModifyAI: boolean;
  canUploadFiles: boolean;
  canChatWithAI: boolean;
}

export const ROLE_PERMISSIONS: Record<ProjectRole, RolePermissions> = {
  owner: {
    role: 'owner',
    permissions: {
      canvas: 'full',
      ai_specialists: 'manage',
      knowledge_files: 'manage',
      members: 'manage',
      project_settings: 'manage',
      analytics: 'full',
      chat: 'full'
    },
    canInviteMembers: true,
    canDeleteProject: true,
    canModifyAI: true,
    canUploadFiles: true,
    canChatWithAI: true
  },
  team_member: {
    role: 'team_member',
    permissions: {
      canvas: 'edit',
      ai_specialists: 'chat', // Team members can chat with AI agents
      knowledge_files: 'view',
      members: 'invite',
      project_settings: 'view',
      analytics: 'basic',
      chat: 'team' // Can participate in team chat and AI conversations
    },
    canInviteMembers: true,
    canDeleteProject: false,
    canModifyAI: false, // Cannot create/modify AI specialists
    canUploadFiles: false,
    canChatWithAI: true // Can chat with existing AI agents
  },
  viewer: {
    role: 'viewer',
    permissions: {
      canvas: 'read_only',
      ai_specialists: 'none',
      knowledge_files: 'none',
      members: 'view',
      project_settings: 'view',
      analytics: 'none',
      chat: 'none' // Viewers have very limited access
    },
    canInviteMembers: false,
    canDeleteProject: false,
    canModifyAI: false,
    canUploadFiles: false,
    canChatWithAI: false
  }
};

export interface ProjectMember {
  id: string;
  project_id: string;
  user_id: string;
  role: ProjectRole | null;
  joined_at: string | null;
  invited_by: string | null;
  status: 'active' | 'pending' | 'suspended' | null;
  profile: {
    id: string;
    username: string | null;
    full_name: string | null;
    avatar_url: string | null;
    email: string;
  };
  permissions: RolePermissions;
}

export interface ProjectInvitation {
  id: string;
  project_id: string;
  email: string;
  role: ProjectRole;
  invited_by: string;
  token: string;
  expires_at: string;
  status: 'pending' | 'accepted' | 'declined' | 'expired';
  created_at: string;
  message?: string;
}

export interface GoogleIntegration {
  id: string;
  user_id: string;
  project_id?: string;
  provider: 'google';
  access_token: string;
  refresh_token: string;
  scope: string[];
  expires_at: string;
  created_at: string;
}

export interface ProjectSettings {
  id: string;
  project_id: string;
  allow_member_invites: boolean;
  require_approval_for_joins: boolean;
  allow_google_integration: boolean;
  canvas_snapshot_public: boolean;
  max_team_members: number;
  max_viewers: number;
  mission_statement?: string | null;
  high_level_goals?: string[] | null;
  created_at: string | null;
  updated_at: string | null;
}
