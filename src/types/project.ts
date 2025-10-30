import type { Database } from './database';
import type { RolePermissions } from './permissions';

// Project types from database
export type Project = Database['public']['Tables']['projects']['Row'];
export type ProjectInsert = Database['public']['Tables']['projects']['Insert'];
export type ProjectUpdate = Database['public']['Tables']['projects']['Update'];

// Project member types
export type ProjectMember = Database['public']['Tables']['project_members']['Row'];
export type ProjectMemberInsert = Database['public']['Tables']['project_members']['Insert'];
export type ProjectMemberUpdate = Database['public']['Tables']['project_members']['Update'];

// Project role enum
export type ProjectRole = 'owner' | 'team_member' | 'viewer' | string;

// Extended project with member information
export interface ProjectWithMembers extends Project {
  members: ProjectMemberWithProfile[];
  member_count: number;
  is_owner: boolean;
  user_role: ProjectRole;
}

// Project member with profile information
export interface ProjectMemberWithProfile extends ProjectMember {
  profile: {
    id: string;
    username: string | null;
    full_name: string | null;
    avatar_url: string | null;
    email: string;
  };
  permissions?: RolePermissions;
}

// Project creation form data
export interface CreateProjectData {
  name: string;
  description?: string;
}

// Project update form data
export interface UpdateProjectData {
  name?: string;
  description?: string;
}

// Project invitation data
export interface InviteMemberData {
  email: string;
  role: ProjectRole;
}

// Project state for context
export interface ProjectState {
  projects: ProjectWithMembers[];
  currentProject: ProjectWithMembers | null;
  loading: boolean;
  error: string | null;
}

// Project context type
export interface ProjectContextType extends ProjectState {
  // Project operations
  createProject: (data: CreateProjectData) => Promise<ProjectWithMembers>;
  updateProject: (projectId: string, data: UpdateProjectData) => Promise<ProjectWithMembers>;
  deleteProject: (projectId: string) => Promise<void>;
  selectProject: (project: ProjectWithMembers | null) => void;

  // Member operations
  inviteMember: (projectId: string, data: InviteMemberData) => Promise<void>;
  updateMemberRole: (projectId: string, memberId: string, role: ProjectRole) => Promise<void>;
  removeMember: (projectId: string, memberId: string) => Promise<void>;

  // Data operations
  refreshProjects: () => Promise<void>;
  loadProjectDetails: (projectId: string) => Promise<ProjectWithMembers>;
}
