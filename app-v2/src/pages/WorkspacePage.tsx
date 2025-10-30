import React from 'react';
import { Container } from '../components/layouts/Container';
import { PageLayout } from '../components/layouts/PageLayout';
import { Card, CardContent } from '../components/ui/Card';

export const WorkspacePage: React.FC = () => {
  const sidebarItems = [
    { path: '/', label: 'Home' },
    { path: '/projects', label: 'Projects' },
    { path: '/knowledge', label: 'Knowledge' },
    { path: '/agents', label: 'Agents' },
    { path: '/bootstrap', label: 'Bootstrap' },
    { path: '/settings', label: 'Settings' },
  ];

  return (
    <PageLayout sidebarItems={sidebarItems}>
      <Container maxWidth="full" className="py-8 text-text">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Workspace</h1>
          <p className="text-textMuted mt-2">AI chat, knowledge files, and agents</p>
        </div>

        <div className="text-center py-12 text-textMuted">
          <p className="text-lg mb-2">💼 Workspace Placeholder</p>
          <p className="text-sm">Workspace features will be implemented here:</p>
          <ul className="text-left max-w-md mx-auto mt-4 space-y-2 text-sm">
            <li>• AI Chat Interface</li>
            <li>• Knowledge Files Management</li>
            <li>• AI Agents Management</li>
            <li>• Canvas/Collaboration Tools</li>
          </ul>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <CardContent>
              <h3 className="font-semibold mb-2">AI Chat</h3>
              <p className="text-sm text-textMuted">Chat interface placeholder</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent>
              <h3 className="font-semibold mb-2">Knowledge Files</h3>
              <p className="text-sm text-textMuted">Knowledge management placeholder</p>
            </CardContent>
          </Card>
        </div>
      </Container>
    </PageLayout>
  );
};

