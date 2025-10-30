import type { RolePermissions } from '../types/permissions';
import type { ProjectRole } from '../types/project';
import { supabase } from './supabase';

export type { ProjectRole };

// Core interfaces
export interface UserProfile {
  id: string;
  username: string | null;
  full_name: string | null;
  avatar_url?: string | null;
  email: string;
}

// Use RolePermissions from the main types file instead of duplicating
export type MemberPermissions = RolePermissions;

export interface ProjectMember {
  id: string;
  project_id: string;
  user_id: string;
  role: ProjectRole;
  status: 'active' | 'suspended' | 'pending';
  joined_at: string;
  invited_by?: string;
  permissions: MemberPermissions;
}

export interface ProjectMemberWithProfile extends ProjectMember {
  profile: UserProfile;
}

export interface ProjectInvitation {
  id: string;
  project_id: string;
  email: string;
  role: ProjectRole;
  invited_by: string;
  token: string;
  expires_at: string;
  status: 'pending' | 'accepted' | 'expired';
  message?: string;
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
  mission_statement?: string;
  high_level_goals?: string[];
  created_at: string | null;
  updated_at: string | null;
}

/**
 * Unified Project Member Service
 * Single source of truth for all project member operations
 */
export class ProjectMemberService {
  // Role permissions mapping
  private static readonly ROLE_PERMISSIONS: Record<ProjectRole, MemberPermissions> = {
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
        ai_specialists: 'chat',
        knowledge_files: 'view',
        members: 'invite',
        project_settings: 'view',
        analytics: 'basic',
        chat: 'team'
      },
      canInviteMembers: true,
      canDeleteProject: false,
      canModifyAI: false,
      canUploadFiles: false,
      canChatWithAI: true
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
        chat: 'none'
      },
      canInviteMembers: false,
      canDeleteProject: false,
      canModifyAI: false,
      canUploadFiles: false,
      canChatWithAI: false
    }
  };

  /**
   * Get all members for a project with their profiles
   */
  static async getProjectMembers(projectId: string): Promise<ProjectMemberWithProfile[]> {
    try {
      // Get project members
      const { data: members, error: membersError } = await supabase
        .from('project_members')
        .select(`
          id,
          project_id,
          user_id,
          role,
          status,
          joined_at,
          invited_by
        `)
        .eq('project_id', projectId)
        .eq('status', 'active')
        .order('joined_at', { ascending: true });

      if (membersError) {
        console.error('Error fetching project members:', membersError);
        throw new Error(`Failed to fetch project members: ${membersError.message}`);
      }

      if (!members || members.length === 0) {
        return [];
      }

      // Get user profiles
      const userIds = members.map(m => m.user_id);
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select(`
          id,
          username,
          full_name,
          avatar_url
        `)
        .in('id', userIds);

      if (profilesError) {
        console.error('Error fetching user profiles:', profilesError);
        throw new Error(`Failed to fetch user profiles: ${profilesError.message}`);
      }

      // Get emails using RPC function
      const profileUserIds = (profiles || []).map(p => p.id);
      let userEmails: { user_id: string; email: string }[] = [];

      if (profileUserIds.length > 0) {
        try {
          const { data: emails, error: emailError } = await supabase
            .rpc('get_user_emails', { user_ids: profileUserIds });

          if (emailError) {
            console.error('Error fetching user emails:', emailError);
          } else {
            userEmails = emails || [];
          }
        } catch (error) {
          console.error('Error calling get_user_emails RPC:', error);
        }
      }

      // Combine profiles with emails
      const profilesWithEmail = (profiles || []).map(profile => {
        const emailData = userEmails.find(e => e.user_id === profile.id);
        return {
          ...profile,
          email: emailData?.email || ''
        };
      });

      // Combine data
      return members.map(member => {
        const profile = profilesWithEmail?.find(p => p.id === member.user_id);
        const permissions = this.ROLE_PERMISSIONS[member.role as ProjectRole];

        return {
          ...member,
          status: member.status as "active" | "pending" | "suspended",
          joined_at: member.joined_at || new Date().toISOString(),
          invited_by: member.invited_by || undefined,
          permissions,
          profile: {
            id: profile?.id || member.user_id,
            username: profile?.username || 'Unknown User',
            full_name: profile?.full_name || 'Unknown User',
            avatar_url: profile?.avatar_url || '',
            email: profile?.email || ''
          }
        };
      });
    } catch (error) {
      console.error('ProjectMemberService.getProjectMembers error:', error);
      throw error;
    }
  }

  /**
   * Get current user's member info for a project
   */
  static async getCurrentUserMemberInfo(projectId: string, userId: string): Promise<ProjectMemberWithProfile | null> {
    try {
      // Get member record
      const { data: member, error: memberError } = await supabase
        .from('project_members')
        .select(`
          id,
          project_id,
          user_id,
          role,
          status,
          joined_at,
          invited_by
        `)
        .eq('project_id', projectId)
        .eq('user_id', userId)
        .eq('status', 'active')
        .single();

      if (memberError) {
        if (memberError.code === 'PGRST116') {
          // No member record found
          return null;
        }
        throw new Error(`Failed to fetch member info: ${memberError.message}`);
      }

      // Get user profile
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select(`
          id,
          username,
          full_name,
          avatar_url
        `)
        .eq('id', userId)
        .single();

      if (profileError) {
        throw new Error(`Failed to fetch user profile: ${profileError.message}`);
      }

      // Get email using RPC function
      let email = '';
      try {
        const { data: userEmail, error: emailError } = await supabase
          .rpc('get_user_email_by_id', { user_id: userId });

        if (emailError) {
          console.error('Error fetching user email:', emailError);
        } else {
          email = userEmail || '';
        }
      } catch (error) {
        console.error('Error calling get_user_email_by_id RPC:', error);
      }

      const permissions = this.ROLE_PERMISSIONS[member.role as ProjectRole];

      return {
        ...member,
        status: member.status as "active" | "pending" | "suspended",
        joined_at: member.joined_at || new Date().toISOString(),
        invited_by: member.invited_by || undefined,
        permissions,
        profile: {
          id: profile.id,
          username: profile.username,
          full_name: profile.full_name,
          avatar_url: profile.avatar_url,
          email: email
        }
      };
    } catch (error) {
      console.error('ProjectMemberService.getCurrentUserMemberInfo error:', error);
      throw error;
    }
  }

  /**
   * Add a user to a project
   */
  static async addUserToProject(
    projectId: string,
    userId: string,
    role: ProjectRole,
    invitedBy: string
  ): Promise<ProjectMemberWithProfile> {
    try {
      console.log('Adding user to project with data:', {
        projectId,
        userId,
        role,
        invitedBy,
        status: 'active'
      });

      // Check if user is already a member
      const existingMember = await this.getCurrentUserMemberInfo(projectId, userId);
      if (existingMember) {
        throw new Error('User is already a member of this project');
      }

      // Add user to project
      const insertData = {
        project_id: projectId,
        user_id: userId,
        role: role,
        status: 'active',
        invited_by: invitedBy
      };

      console.log('Insert data:', insertData);

      const { data: member, error: memberError } = await supabase
        .from('project_members')
        .insert(insertData)
        .select()
        .single();

      if (memberError) {
        console.error('Database error details:', memberError);
        throw new Error(`Failed to add user to project: ${memberError.message}`);
      }

      // Get user profile
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select(`
          id,
          username,
          full_name,
          avatar_url
        `)
        .eq('id', userId)
        .single();

      if (profileError) {
        throw new Error(`Failed to fetch user profile: ${profileError.message}`);
      }

      // For now, we'll use empty email since we can't access admin functions from frontend
      // TODO: Implement proper email fetching via RPC function or other means
      const email = '';

      const permissions = this.ROLE_PERMISSIONS[role];

      return {
        ...member,
        status: member.status as "active" | "pending" | "suspended",
        joined_at: member.joined_at || new Date().toISOString(),
        invited_by: member.invited_by || undefined,
        permissions,
        profile: {
          id: profile.id,
          username: profile.username,
          full_name: profile.full_name,
          avatar_url: profile.avatar_url,
          email: email
        }
      };
    } catch (error) {
      console.error('ProjectMemberService.addUserToProject error:', error);
      throw error;
    }
  }

  /**
   * Update member role
   */
  static async updateMemberRole(
    projectId: string,
    memberId: string,
    newRole: ProjectRole
  ): Promise<ProjectMemberWithProfile> {
    try {
      // Update member role
      const { data: member, error: memberError } = await supabase
        .from('project_members')
        .update({ role: newRole })
        .eq('id', memberId)
        .eq('project_id', projectId)
        .select()
        .single();

      if (memberError) {
        throw new Error(`Failed to update member role: ${memberError.message}`);
      }

      // Get user profile
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select(`
          id,
          username,
          full_name,
          avatar_url
        `)
        .eq('id', member.user_id)
        .single();

      if (profileError) {
        throw new Error(`Failed to fetch user profile: ${profileError.message}`);
      }

      // Get email using RPC function
      let email = '';
      try {
        const { data: userEmail, error: emailError } = await supabase
          .rpc('get_user_email_by_id', { user_id: member.user_id });

        if (emailError) {
          console.error('Error fetching user email:', emailError);
        } else {
          email = userEmail || '';
        }
      } catch (error) {
        console.error('Error calling get_user_email_by_id RPC:', error);
      }

      const permissions = this.ROLE_PERMISSIONS[newRole];

      return {
        ...member,
        status: member.status as "active" | "pending" | "suspended",
        joined_at: member.joined_at || new Date().toISOString(),
        invited_by: member.invited_by || undefined,
        permissions,
        profile: {
          id: profile.id,
          username: profile.username,
          full_name: profile.full_name,
          avatar_url: profile.avatar_url,
          email: email
        }
      };
    } catch (error) {
      console.error('ProjectMemberService.updateMemberRole error:', error);
      throw error;
    }
  }

  /**
   * Remove member from project
   */
  static async removeMember(projectId: string, memberId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('project_members')
        .delete()
        .eq('id', memberId)
        .eq('project_id', projectId);

      if (error) {
        throw new Error(`Failed to remove member: ${error.message}`);
      }
    } catch (error) {
      console.error('ProjectMemberService.removeMember error:', error);
      throw error;
    }
  }

  /**
   * Suspend member access
   */
  static async suspendMember(projectId: string, memberId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('project_members')
        .update({ status: 'suspended' })
        .eq('id', memberId)
        .eq('project_id', projectId);

      if (error) {
        throw new Error(`Failed to suspend member: ${error.message}`);
      }
    } catch (error) {
      console.error('ProjectMemberService.suspendMember error:', error);
      throw error;
    }
  }

  /**
   * Get all registered users (for project owner to select from)
   */
  static async getAllRegisteredUsers(): Promise<UserProfile[]> {
    try {
      console.log('Fetching all registered users...');

      // Ensure user is authenticated
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) {
        console.error('User not authenticated:', authError);
        throw new Error('User must be authenticated to fetch registered users');
      }

      console.log('User authenticated:', user.email || user.id);

      const { data, error } = await supabase
        .from('profiles')
        .select(`
          id,
          username,
          full_name,
          avatar_url
        `)
        .order('full_name', { ascending: true });

      if (error) {
        console.error('Error fetching profiles:', error);
        throw new Error(`Failed to fetch registered users: ${error.message}`);
      }

      console.log('Raw profiles data:', data);
      console.log('Number of profiles found:', data?.length || 0);

      // Get emails using RPC function
      const userIds = (data || []).map(p => p.id);
      console.log('User IDs to fetch emails for:', userIds);

      let userEmails: { user_id: string; email: string }[] = [];

      if (userIds.length > 0) {
        try {
          const { data: emails, error: emailError } = await supabase
            .rpc('get_user_emails', { user_ids: userIds });

          if (emailError) {
            console.error('Error fetching user emails:', emailError);
          } else {
            userEmails = emails || [];
            console.log('User emails fetched:', userEmails);
          }
        } catch (error) {
          console.error('Error calling get_user_emails RPC:', error);
        }
      }

      // Combine profiles with emails
      const profilesWithEmail = (data || []).map(profile => {
        const emailData = userEmails.find(e => e.user_id === profile.id);
        return {
          ...profile,
          email: emailData?.email || ''
        };
      });

      console.log('Final profiles with emails:', profilesWithEmail);
      return profilesWithEmail;
    } catch (error) {
      console.error('ProjectMemberService.getAllRegisteredUsers error:', error);
      throw error;
    }
  }

  /**
   * Get project settings
   */
  static async getProjectSettings(projectId: string): Promise<ProjectSettings> {
    try {
      const { data, error } = await supabase
        .from('project_settings')
        .select('*')
        .eq('project_id', projectId)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          // No settings found, create default
          console.log('No project settings found, creating default settings...');
          return this.createDefaultSettings(projectId);
        }
        throw new Error(`Failed to fetch project settings: ${error.message}`);
      }

      return data;
    } catch (error) {
      console.error('ProjectMemberService.getProjectSettings error:', error);
      throw error;
    }
  }

  /**
   * Update project settings
   */
  static async updateProjectSettings(
    projectId: string,
    settings: Partial<ProjectSettings>
  ): Promise<ProjectSettings> {
    try {
      // First, check if settings exist
      const { data: existingSettings, error: fetchError } = await supabase
        .from('project_settings')
        .select('*')
        .eq('project_id', projectId)
        .single();

      if (fetchError && fetchError.code !== 'PGRST116') {
        throw new Error(`Failed to check existing settings: ${fetchError.message}`);
      }

      if (existingSettings) {
        // Update existing settings
        const { data, error } = await supabase
          .from('project_settings')
          .update({
            ...settings,
            updated_at: new Date().toISOString()
          })
          .eq('project_id', projectId)
          .select()
          .single();

        if (error) {
          throw new Error(`Failed to update project settings: ${error.message}`);
        }

        return data;
      } else {
        // Create new settings if they don't exist
        return await this.createDefaultSettings(projectId, settings);
      }
    } catch (error) {
      console.error('ProjectMemberService.updateProjectSettings error:', error);
      throw error;
    }
  }

  /**
   * Create default project settings
   */
  private static async createDefaultSettings(projectId: string, customSettings?: Partial<ProjectSettings>): Promise<ProjectSettings> {
    try {
      // First, try to get existing settings to avoid duplicate key error
      const { data: existingSettings, error: fetchError } = await supabase
        .from('project_settings')
        .select('*')
        .eq('project_id', projectId)
        .single();

      if (fetchError && fetchError.code !== 'PGRST116') {
        throw new Error(`Failed to check existing settings: ${fetchError.message}`);
      }

      // If settings already exist, return them
      if (existingSettings) {
        return existingSettings;
      }

      // Create new settings with custom settings merged in
      const defaultSettings = {
        project_id: projectId,
        allow_member_invites: true,
        require_approval_for_joins: false,
        allow_google_integration: true,
        canvas_snapshot_public: false,
        max_team_members: 50,
        max_viewers: 100,
        mission_statement: '',
        high_level_goals: [],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      const { data, error } = await supabase
        .from('project_settings')
        .insert({
          ...defaultSettings,
          ...customSettings
        })
        .select()
        .single();

      if (error) {
        throw new Error(`Failed to create default settings: ${error.message}`);
      }

      return data;
    } catch (error) {
      console.error('ProjectMemberService.createDefaultSettings error:', error);
      throw error;
    }
  }

  /**
   * Check if user has permission for an action
   */
  static async checkPermission(
    projectId: string,
    userId: string,
    action: 'read' | 'write' | 'admin'
  ): Promise<boolean> {
    try {
      const member = await this.getCurrentUserMemberInfo(projectId, userId);
      if (!member) return false;

      switch (action) {
        case 'read':
          return ['owner', 'team_member', 'viewer'].includes(member.role);
        case 'write':
          return ['owner', 'team_member'].includes(member.role);
        case 'admin':
          return member.role === 'owner';
        default:
          return false;
      }
    } catch (error) {
      console.error('ProjectMemberService.checkPermission error:', error);
      return false;
    }
  }
}
