import type { ProjectWithMembers } from '@shared/types/project';
import { Calendar, Crown, Eye, Shield, User, Users } from 'lucide-react';
import React from 'react';
import { Card, CardContent } from '../ui/Card';

interface ProjectCardProps {
  project: ProjectWithMembers;
  onSelect?: (project: ProjectWithMembers) => void;
}

export const ProjectCard: React.FC<ProjectCardProps> = ({ project, onSelect }) => {
  const getRoleConfig = (role: string) => {
    switch (role) {
      case 'owner':
        return { icon: Crown, color: 'text-purple-400', bg: 'bg-purple-500/10', border: 'border-purple-500/30' };
      case 'admin':
        return { icon: Shield, color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/30' };
      case 'member':
      case 'team_member':
        return { icon: User, color: 'text-green-400', bg: 'bg-green-500/10', border: 'border-green-500/30' };
      case 'viewer':
        return { icon: Eye, color: 'text-gray-400', bg: 'bg-gray-500/10', border: 'border-gray-500/30' };
      default:
        return { icon: User, color: 'text-textMuted', bg: 'bg-surface2', border: 'border-border' };
    }
  };

  const roleConfig = getRoleConfig(project.user_role);
  const RoleIcon = roleConfig.icon;

  return (
    <Card
      className={`cursor-pointer transition-all duration-300 hover:shadow-xl hover:scale-[1.02] ${onSelect ? '' : 'opacity-60'}`}
      onClick={() => onSelect?.(project)}
    >
      <CardContent className="p-6">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1 min-w-0">
            <h3 className="text-xl font-semibold text-text mb-1 truncate">{project.name}</h3>
            {project.description && (
              <p className="text-sm text-textMuted line-clamp-2 mt-1">{project.description}</p>
            )}
          </div>

          {/* Role Badge */}
          <div className={`ml-4 flex items-center px-3 py-1.5 rounded-lg text-xs font-medium ${roleConfig.bg} ${roleConfig.border} border`}>
            <RoleIcon className={`w-3.5 h-3.5 mr-1.5 ${roleConfig.color}`} />
            <span className={`${roleConfig.color} capitalize`}>{project.user_role}</span>
          </div>
        </div>

        {/* Stats */}
        <div className="flex items-center justify-between text-sm text-textMuted mb-4">
          <div className="flex items-center space-x-1">
            <Users className="w-4 h-4" />
            <span>{project.member_count} {project.member_count === 1 ? 'member' : 'members'}</span>
          </div>
          <div className="flex items-center space-x-1">
            <Calendar className="w-4 h-4" />
            <span>{project.created_at ? new Date(project.created_at).toLocaleDateString() : 'Unknown'}</span>
          </div>
        </div>

        {/* Members Preview */}
        {project.members.length > 0 && (
          <div className="flex items-center pt-4 border-t border-border">
            <div className="flex -space-x-2">
              {project.members.slice(0, 4).map((member) => {
                const initials = (member.profile.full_name || member.profile.email || '?')
                  .split(' ')
                  .map(n => n[0])
                  .join('')
                  .toUpperCase()
                  .slice(0, 2);

                return (
                  <div
                    key={member.id}
                    className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-400 to-purple-500 flex items-center justify-center text-white text-xs font-medium border-2 border-surface shadow-lg"
                    title={member.profile.full_name || member.profile.email}
                  >
                    {initials}
                  </div>
                );
              })}
              {project.members.length > 4 && (
                <div className="w-8 h-8 rounded-full bg-surface2 border-2 border-surface flex items-center justify-center text-textMuted text-xs font-medium shadow-lg">
                  +{project.members.length - 4}
                </div>
              )}
            </div>
            <span className="ml-3 text-xs text-textMuted">
              {project.members.length === 1 ? 'Team member' : 'Team members'}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

