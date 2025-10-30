import React from 'react';
import { useParams } from 'react-router-dom';
import { Container } from '../components/layouts/Container';
import { PageLayout } from '../components/layouts/PageLayout';
import { Card, CardContent, CardHeader } from '../components/ui/Card';

export const KnowledgeDetailPage: React.FC = () => {
  const { id } = useParams();

  const sidebarItems = [
    { path: '/', label: 'Home' },
    { path: '/knowledge', label: 'Knowledge' },
    { path: `/knowledge/file/${id}`, label: 'File' },
    { path: '/test-centre', label: 'Test Centre' },
  ];

  return (
    <PageLayout sidebarItems={sidebarItems} headerTitle="Knowledge File">
      <Container maxWidth="2xl" className="py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-text">File {id}</h1>
          <p className="text-textMuted mt-2">Details, versions and RAG status</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold text-text">Metadata</h2>
            </CardHeader>
            <CardContent>
              <p className="text-textMuted text-sm">Metadata placeholder</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold text-text">Versions</h2>
            </CardHeader>
            <CardContent>
              <p className="text-textMuted text-sm">Versions timeline placeholder</p>
            </CardContent>
          </Card>
        </div>
      </Container>
    </PageLayout>
  );
};


