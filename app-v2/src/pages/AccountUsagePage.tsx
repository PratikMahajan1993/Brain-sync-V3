import React from 'react';
import { Container } from '../components/layouts/Container';
import { PageLayout } from '../components/layouts/PageLayout';
import { Card, CardContent, CardHeader } from '../components/ui/Card';

export const AccountUsagePage: React.FC = () => {
  const sidebarItems = [
    { path: '/', label: 'Home' },
    { path: '/settings', label: 'Settings' },
    { path: '/account/usage', label: 'Usage' },
    { path: '/test-centre', label: 'Test Centre' },
  ];

  return (
    <PageLayout sidebarItems={sidebarItems} headerTitle="Usage & Billing">
      <Container maxWidth="2xl" className="py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-text">Usage & Billing</h1>
          <p className="text-textMuted mt-2">Track tokens, costs, and provider usage</p>
        </div>

        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold text-text">Overview</h2>
          </CardHeader>
          <CardContent>
            <p className="text-textMuted text-sm">Usage charts and stats placeholder</p>
          </CardContent>
        </Card>
      </Container>
    </PageLayout>
  );
};


