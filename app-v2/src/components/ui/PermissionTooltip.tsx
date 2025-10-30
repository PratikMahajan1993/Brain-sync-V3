import { Lock } from 'lucide-react';
import React, { useRef, useState } from 'react';

interface PermissionTooltipProps {
  children: React.ReactNode;
  hasPermission: boolean;
  tooltip?: string;
  placement?: 'top' | 'bottom' | 'left' | 'right';
}

export const PermissionTooltip: React.FC<PermissionTooltipProps> = ({
  children,
  hasPermission,
  tooltip = 'You do not have permission to perform this action',
  placement = 'top',
}) => {
  const [showTooltip, setShowTooltip] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // If user has permission, render children normally
  if (hasPermission) {
    return <>{children}</>;
  }

  const getPlacementClasses = () => {
    switch (placement) {
      case 'top':
        return 'bottom-full left-1/2 -translate-x-1/2 mb-2';
      case 'bottom':
        return 'top-full left-1/2 -translate-x-1/2 mt-2';
      case 'left':
        return 'right-full top-1/2 -translate-y-1/2 mr-2';
      case 'right':
        return 'left-full top-1/2 -translate-y-1/2 ml-2';
      default:
        return 'bottom-full left-1/2 -translate-x-1/2 mb-2';
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative inline-block"
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
      onFocus={() => setShowTooltip(true)}
      onBlur={() => setShowTooltip(false)}
    >
      {/* Wrap children with disabled styling */}
      <div className="opacity-50 cursor-not-allowed pointer-events-none">
        {children}
      </div>

      {/* Tooltip */}
      {showTooltip && (
        <div
          className={`
            absolute ${getPlacementClasses()} z-50
            px-3 py-2
            bg-surface-2 border border-border
            rounded-lg shadow-lg
            text-sm text-textMuted
            whitespace-nowrap
            animate-in fade-in zoom-in-95 duration-100
          `}
        >
          <div className="flex items-center space-x-2">
            <Lock className="w-4 h-4 text-danger" />
            <span>{tooltip}</span>
          </div>

          {/* Arrow */}
          <div
            className={`
              absolute w-2 h-2
              bg-surface-2 border-border
              transform rotate-45
              ${placement === 'top' ? 'bottom-[-5px] left-1/2 -translate-x-1/2 border-b border-r' : ''}
              ${placement === 'bottom' ? 'top-[-5px] left-1/2 -translate-x-1/2 border-t border-l' : ''}
              ${placement === 'left' ? 'right-[-5px] top-1/2 -translate-y-1/2 border-r border-t' : ''}
              ${placement === 'right' ? 'left-[-5px] top-1/2 -translate-y-1/2 border-l border-b' : ''}
            `}
          />
        </div>
      )}
    </div>
  );
};

// Hook for checking permissions
export const usePermissions = (userId?: string, resourceOwnerId?: string) => {
  // TODO: Implement actual permission logic
  // For now, just check if user is the owner
  const isOwner = userId === resourceOwnerId;

  return {
    canView: true, // Everyone can view
    canEdit: isOwner,
    canDelete: isOwner,
    canCreate: !!userId, // Any authenticated user can create
  };
};

