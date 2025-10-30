import { clsx } from 'clsx';
import React, { createContext, useContext, useState } from 'react';

interface TabsContextValue {
  activeTab: string;
  setActiveTab: (value: string) => void;
}

const TabsContext = createContext<TabsContextValue | undefined>(undefined);

const useTabsContext = () => {
  const context = useContext(TabsContext);
  if (!context) {
    throw new Error('Tabs components must be used within a Tabs component');
  }
  return context;
};

export interface TabsProps {
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  children: React.ReactNode;
  className?: string;
}

export const Tabs: React.FC<TabsProps> = ({
  defaultValue,
  value: controlledValue,
  onValueChange,
  children,
  className,
}) => {
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue || '');

  const isControlled = controlledValue !== undefined;
  const activeTab = isControlled ? controlledValue : uncontrolledValue;

  const setActiveTab = (newValue: string) => {
    if (!isControlled) {
      setUncontrolledValue(newValue);
    }
    onValueChange?.(newValue);
  };

  return (
    <TabsContext.Provider value={{ activeTab, setActiveTab }}>
      <div className={clsx('w-full', className)}>{children}</div>
    </TabsContext.Provider>
  );
};

export interface TabsListProps {
  children: React.ReactNode;
  variant?: 'line' | 'pill' | 'enclosed';
  className?: string;
}

export const TabsList: React.FC<TabsListProps> = ({
  children,
  variant = 'line',
  className,
}) => {
  const variantClasses = {
    line: 'border-b border-border',
    pill: 'bg-surface-2 rounded-lg p-1',
    enclosed: 'border-b border-border',
  };

  return (
    <div
      role="tablist"
      className={clsx(
        'flex items-center gap-1',
        variantClasses[variant],
        className
      )}
    >
      {children}
    </div>
  );
};

export interface TabsTriggerProps {
  value: string;
  children: React.ReactNode;
  disabled?: boolean;
  className?: string;
}

export const TabsTrigger: React.FC<TabsTriggerProps> = ({
  value,
  children,
  disabled = false,
  className,
}) => {
  const { activeTab, setActiveTab } = useTabsContext();
  const isActive = activeTab === value;

  return (
    <button
      role="tab"
      aria-selected={isActive}
      aria-controls={`panel-${value}`}
      disabled={disabled}
      onClick={() => setActiveTab(value)}
      className={clsx(
        'relative px-4 py-2 text-sm font-medium transition-all',
        'focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 rounded-md',
        isActive
          ? 'text-text'
          : 'text-textMuted hover:text-text',
        disabled && 'opacity-50 cursor-not-allowed',
        className
      )}
    >
      {children}

      {/* Underline indicator for line variant */}
      {isActive && (
        <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-500 rounded-full" />
      )}
    </button>
  );
};

export interface TabsContentProps {
  value: string;
  children: React.ReactNode;
  className?: string;
}

export const TabsContent: React.FC<TabsContentProps> = ({
  value,
  children,
  className,
}) => {
  const { activeTab } = useTabsContext();

  if (activeTab !== value) return null;

  return (
    <div
      role="tabpanel"
      id={`panel-${value}`}
      aria-labelledby={`tab-${value}`}
      className={clsx('mt-4 focus:outline-none', className)}
    >
      {children}
    </div>
  );
};

// Example usage component for documentation
export const TabsExample: React.FC = () => {
  return (
    <Tabs defaultValue="tab1" className="w-full max-w-md">
      <TabsList>
        <TabsTrigger value="tab1">Account</TabsTrigger>
        <TabsTrigger value="tab2">Password</TabsTrigger>
        <TabsTrigger value="tab3" disabled>
          Billing
        </TabsTrigger>
      </TabsList>

      <TabsContent value="tab1">
        <div className="p-4 bg-surface rounded-lg border border-border">
          <h3 className="text-lg font-semibold mb-2">Account Settings</h3>
          <p className="text-textMuted">Manage your account settings here.</p>
        </div>
      </TabsContent>

      <TabsContent value="tab2">
        <div className="p-4 bg-surface rounded-lg border border-border">
          <h3 className="text-lg font-semibold mb-2">Password Settings</h3>
          <p className="text-textMuted">Change your password here.</p>
        </div>
      </TabsContent>

      <TabsContent value="tab3">
        <div className="p-4 bg-surface rounded-lg border border-border">
          <h3 className="text-lg font-semibold mb-2">Billing Settings</h3>
          <p className="text-textMuted">Manage your billing information.</p>
        </div>
      </TabsContent>
    </Tabs>
  );
};

