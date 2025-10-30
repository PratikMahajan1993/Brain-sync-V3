import React from 'react';
import { Container } from '../components/layouts/Container';
import { PageLayout } from '../components/layouts/PageLayout';
import { Card, CardContent, CardHeader } from '../components/ui/Card';

export const TestCentrePage: React.FC = () => {
  const sidebarItems = [
    { path: '/', label: 'Home' },
    { path: '/test-centre', label: 'Test Centre' },
  ];

  return (
    <PageLayout sidebarItems={sidebarItems} headerTitle="Test Centre">
      <Container maxWidth="2xl" className="py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-text">Test Centre</h1>
          <p className="text-textMuted mt-2">Host all test/demo components here</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold text-text">RAG Testing</h2>
            </CardHeader>
            <CardContent>
              <p className="text-textMuted text-sm">Harness placeholder</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold text-text">Chat/Synapse Harness</h2>
            </CardHeader>
            <CardContent>
              <p className="text-textMuted text-sm">Chat demo placeholder</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold text-text">Diff Viewer</h2>
            </CardHeader>
            <CardContent>
              <p className="text-textMuted text-sm">Diff viewer placeholder</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold text-text">Agents Sandbox</h2>
            </CardHeader>
            <CardContent>
              <p className="text-textMuted text-sm">Agent execution placeholder</p>
            </CardContent>
          </Card>
        </div>
      </Container>
    </PageLayout>
  );
};


