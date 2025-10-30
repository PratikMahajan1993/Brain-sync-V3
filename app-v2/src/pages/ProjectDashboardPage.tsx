import React from 'react';
import { useParams } from 'react-router-dom';
import { Container } from '../components/layouts/Container';
import { PageLayout } from '../components/layouts/PageLayout';
import { Card, CardContent, CardHeader } from '../components/ui/Card';

export const ProjectDashboardPage: React.FC = () => {
  const { id } = useParams();

  const sidebarItems = [
    { path: '/', label: 'Home' },
    { path: '/projects', label: 'Projects' },
    { path: `/project/${id}`, label: 'Project' },
    { path: `/workspace/${id}`, label: 'Workspace' },
    { path: '/knowledge', label: 'Knowledge' },
    { path: '/agents', label: 'Agents' },
    { path: '/bootstrap', label: 'Bootstrap' },
    { path: '/test-centre', label: 'Test Centre' },
  ];

  return (
    <PageLayout sidebarItems={sidebarItems} headerTitle="Project Overview">
      <Container maxWidth="2xl" className="py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-text">Project {id}</h1>
          <p className="text-textMuted mt-2">Overview, members, agents, and recent activity</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold text-text">Members</h2>
            </CardHeader>
            <CardContent>
              <p className="text-textMuted text-sm">Members list placeholder</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold text-text">Agents</h2>
            </CardHeader>
            <CardContent>
              <p className="text-textMuted text-sm">Agents overview placeholder</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold text-text">Knowledge Files</h2>
            </CardHeader>
            <CardContent>
              <p className="text-textMuted text-sm">Recent files placeholder</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold text-text">Recent Sessions</h2>
            </CardHeader>
            <CardContent>
              <p className="text-textMuted text-sm">Recent sessions placeholder</p>
            </CardContent>
          </Card>
        </div>
      </Container>
    </PageLayout>
  );
};


