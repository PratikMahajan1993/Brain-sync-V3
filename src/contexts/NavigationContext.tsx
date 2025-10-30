import React, { createContext, ReactNode, useContext, useState } from 'react';

type ViewType = 'workspace' | 'test-dashboard' | 'rag-test';

interface NavigationContextType {
  currentView: ViewType;
  setCurrentView: (view: ViewType) => void;
  navigateToWorkspace: () => void;
  navigateToTestDashboard: () => void;
  navigateToRAGTest: () => void;
}

const NavigationContext = createContext<NavigationContextType | undefined>(undefined);

interface NavigationProviderProps {
  children: ReactNode;
}

export const NavigationProvider: React.FC<NavigationProviderProps> = ({ children }) => {
  const [currentView, setCurrentView] = useState<ViewType>('workspace');

  const navigateToWorkspace = () => setCurrentView('workspace');
  const navigateToTestDashboard = () => setCurrentView('test-dashboard');
  const navigateToRAGTest = () => setCurrentView('rag-test');

  return (
    <NavigationContext.Provider
      value={{
        currentView,
        setCurrentView,
        navigateToWorkspace,
        navigateToTestDashboard,
        navigateToRAGTest,
      }}
    >
      {children}
    </NavigationContext.Provider>
  );
};

export const useNavigation = () => {
  const context = useContext(NavigationContext);
  if (context === undefined) {
    throw new Error('useNavigation must be used within a NavigationProvider');
  }
  return context;
};
