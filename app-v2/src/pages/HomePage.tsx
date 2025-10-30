import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Container } from '../components/layouts/Container';
import { PageLayout } from '../components/layouts/PageLayout';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader } from '../components/ui/Card';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();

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
      <Container maxWidth="2xl" className="py-8 text-text">
        <div className="mb-8 text-center">
          <h1 className="text-4xl font-bold mb-4">Brain Sync Desktop</h1>
          <p className="text-lg text-textMuted">
            Revamped UI - Ready for feature integration
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <Card hover>
            <CardHeader>
              <h2 className="text-xl font-semibold">UI Components</h2>
            </CardHeader>
            <CardContent>
              <p className="text-textMuted mb-4">
                Complete component library with Button, Input, Textarea, Select, Card, and more
              </p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="primary">Button</Button>
                <Button size="sm" variant="outline">Outline</Button>
                <Button size="sm" variant="ghost">Ghost</Button>
                <Button size="sm" variant="danger">Danger</Button>
              </div>
            </CardContent>
          </Card>

          <Card hover>
            <CardHeader>
              <h2 className="text-xl font-semibold">Layout System</h2>
            </CardHeader>
            <CardContent>
              <p className="text-textMuted mb-4">
                Flexible layout components: Sidebar, Header, Container, PageLayout
              </p>
              <p className="text-sm text-textMuted">
                Responsive and accessible layout structure ready for content
              </p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <h2 className="text-xl font-semibold">Quick Navigation</h2>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-4">
              <Button onClick={() => navigate('/auth')} variant="primary">Auth</Button>
              <Button onClick={() => navigate('/projects')} variant="secondary">Projects</Button>
              <Button onClick={() => navigate('/knowledge')} variant="outline">Knowledge</Button>
              <Button onClick={() => navigate('/agents')} variant="ghost">Agents</Button>
              <Button onClick={() => navigate('/bootstrap')} variant="outline">Bootstrap</Button>
              <Button onClick={() => navigate('/settings')} variant="primary">Settings</Button>
            </div>
          </CardContent>
        </Card>
      </Container>
    </PageLayout>
  );
};

