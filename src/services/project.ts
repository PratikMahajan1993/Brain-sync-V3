import type {
    CreateProjectData,
    InviteMemberData,
    ProjectInsert,
    ProjectRole,
    ProjectUpdate,
    ProjectWithMembers,
    UpdateProjectData
} from '../types/project';
import { ProjectMemberService } from './ProjectMemberService';
import { supabase } from './supabase';

export class ProjectService {
  // Get all projects for the current user
  static async getProjectsForUser(userId: string): Promise<ProjectWithMembers[]> {
    console.log('ProjectService: Getting projects for user:', userId);

    try {
      // First try RPC function
      const { data: rpcData, error: rpcError } = await supabase
        .rpc('get_projects_for_user', { p_user_id: userId });

      if (rpcError) {
        console.warn('ProjectService: RPC function failed, trying fallback query:', rpcError);

        // Fallback: Get projects where user is owner or member
        const { data: projects, error: projectsError } = await supabase
          .from('projects')
          .select(`
            *
          `)
          .or(`owner_id.eq.${userId},id.in.(select project_id from project_members where user_id.eq.${userId})`);

        if (projectsError) {
          console.error('ProjectService: Fallback query error:', projectsError);
          throw projectsError;
        }

        console.log('ProjectService: Fallback query data:', projects);

        // Process the fallback data
        const projectsWithMembers = await Promise.all(
          projects.map(async (project) => {
            const members = await ProjectMemberService.getProjectMembers(project.id);
            const memberCount = members.length;
            const isOwner = project.owner_id === userId;
            const userRole = members.find(m => m.user_id === userId)?.role || 'viewer';

            return {
              ...project,
              members,
              member_count: memberCount,
              is_owner: isOwner,
              user_role: userRole
            } as ProjectWithMembers;
          })
        );

        return projectsWithMembers;
      }

      console.log('ProjectService: RPC data:', rpcData);

      // For each project, get the members and additional details
      const projectsWithMembers = await Promise.all(
        rpcData.map(async (project) => {
          const members = await ProjectMemberService.getProjectMembers(project.id);
          const memberCount = members.length;
          const isOwner = project.owner_id === userId;
          const userRole = members.find(m => m.user_id === userId)?.role || 'viewer';

          return {
            ...project,
            members,
            member_count: memberCount,
            is_owner: isOwner,
            user_role: userRole
          } as ProjectWithMembers;
        })
      );

      return projectsWithMembers;
    } catch (error) {
      console.error('ProjectService: Error in getProjectsForUser:', error);
      throw error;
    }
  }

  // Get a specific project by ID
  static async getProject(projectId: string): Promise<ProjectWithMembers> {
    const { data: project, error: projectError } = await supabase
      .from('projects')
      .select('*')
      .eq('id', projectId)
      .single();

    if (projectError) throw projectError;

    const members = await ProjectMemberService.getProjectMembers(projectId);
    const memberCount = members.length;
    const currentUserId = await this.getCurrentUserId();
    const isOwner = project.owner_id === currentUserId;
    const userRole = members.find(m => m.user_id === currentUserId)?.role || 'viewer';

    return {
      ...project,
      members,
      member_count: memberCount,
      is_owner: isOwner,
      user_role: userRole
    } as ProjectWithMembers;
  }

  // Create a new project
  static async createProject(userId: string, data: CreateProjectData): Promise<ProjectWithMembers> {
    // Create the project
    const { data: project, error: projectError } = await supabase
      .from('projects')
      .insert({
        name: data.name,
        description: data.description || null,
        owner_id: userId
      } as ProjectInsert)
      .select()
      .single();

    if (projectError) throw projectError;

    // Add the owner as a member with 'owner' role
    const { error: memberError } = await supabase
      .from('project_members')
      .insert({
        project_id: project.id,
        user_id: userId,
        role: 'owner'
      });

    if (memberError) throw memberError;

    // Create default agents for the new project
    try {
      const { DefaultAgentService } = await import('./DefaultAgentService');
      await DefaultAgentService.initializeDefaultAgents(project.id, userId);
      console.log(`Successfully created default agents for project: ${project.id}`);
    } catch (agentError) {
      console.error('Error creating default agents:', agentError);
      // Don't fail project creation if agents fail
    }

    // Return the project with members
    return this.getProject(project.id);
  }

  // Update a project
  static async updateProject(projectId: string, data: UpdateProjectData): Promise<ProjectWithMembers> {
    const { error } = await supabase
      .from('projects')
      .update({
        name: data.name,
        description: data.description,
        updated_at: new Date().toISOString()
      } as ProjectUpdate)
      .eq('id', projectId);

    if (error) throw error;

    return this.getProject(projectId);
  }

  // Delete a project
  static async deleteProject(projectId: string): Promise<void> {
    // First, delete all project members
    const { error: membersError } = await supabase
      .from('project_members')
      .delete()
      .eq('project_id', projectId);

    if (membersError) throw membersError;

    // Then delete the project
    const { error: projectError } = await supabase
      .from('projects')
      .delete()
      .eq('id', projectId);

    if (projectError) throw projectError;
  }


  // Invite a member to a project
  static async inviteMember(_projectId: string, _data: InviteMemberData): Promise<void> {
    // TODO: Implement proper user lookup without admin privileges
    // For now, we'll skip the user validation and assume the email is valid
    // In a real implementation, you'd need to create an RPC function or use a different approach
    throw new Error('Member invitation not yet implemented. Please use the Account Management panel.');

    // This method is deprecated - use ProjectMemberService.inviteMember instead
  }

  // Update member role
  static async updateMemberRole(projectId: string, memberId: string, role: ProjectRole): Promise<void> {
    const { error } = await supabase
      .from('project_members')
      .update({ role })
      .eq('project_id', projectId)
      .eq('user_id', memberId);

    if (error) throw error;
  }

  // Remove a member from a project
  static async removeMember(projectId: string, memberId: string): Promise<void> {
    const { error } = await supabase
      .from('project_members')
      .delete()
      .eq('project_id', projectId)
      .eq('user_id', memberId);

    if (error) throw error;
  }

  // Helper method to get current user ID
  private static async getCurrentUserId(): Promise<string> {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) throw new Error('User not authenticated');
    return user.id;
  }

  // Check if user has permission for an action
  static async checkPermission(projectId: string, action: 'read' | 'write' | 'admin'): Promise<boolean> {
    const userId = await this.getCurrentUserId();
    const project = await this.getProject(projectId);

    const member = project.members.find(m => m.user_id === userId);
    if (!member) return false;

    switch (action) {
      case 'read':
        return ['owner', 'admin', 'member', 'viewer'].includes(member.role as any);
      case 'write':
        return ['owner', 'admin', 'member'].includes(member.role as any);
      case 'admin':
        return ['owner', 'admin'].includes(member.role as any);
      default:
        return false;
    }
  }
}
