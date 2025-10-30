import React from 'react';
import { Container } from '../components/layouts/Container';
import { PageLayout } from '../components/layouts/PageLayout';
import { Card, CardContent, CardHeader } from '../components/ui/Card';

export const SettingsPage: React.FC = () => {
  const sidebarItems = [
    { path: '/', label: 'Home' },
    { path: '/settings', label: 'Settings' },
    { path: '/account/usage', label: 'Usage' },
    { path: '/test-centre', label: 'Test Centre' },
  ];

  return (
    <PageLayout sidebarItems={sidebarItems} headerTitle="Settings">
      <Container maxWidth="2xl" className="py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-text">Settings</h1>
          <p className="text-textMuted mt-2">Customize your desktop experience</p>
        </div>

        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold text-text">Appearance</h2>
          </CardHeader>
          <CardContent>
            <p className="text-textMuted text-sm">Theme toggle placeholder</p>
          </CardContent>
        </Card>
      </Container>
    </PageLayout>
  );
};


