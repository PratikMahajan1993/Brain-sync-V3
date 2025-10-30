import { AlertCircle, FileText, Loader2 } from 'lucide-react';
import React, { useEffect } from 'react';
import { Container } from '../components/layouts/Container';
import { PageLayout } from '../components/layouts/PageLayout';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { useKnowledgeV2 } from '../stores/useKnowledgeV2';
import { useProjectsV2 } from '../stores/useProjectsV2';

export const KnowledgeListPage: React.FC = () => {
  const { currentProject } = useProjectsV2();
  const { files, loading, error, loadFiles } = useKnowledgeV2();

  const sidebarItems = [
    { path: '/', label: 'Home' },
    { path: '/projects', label: 'Projects' },
    { path: '/knowledge', label: 'Knowledge' },
    { path: '/agents', label: 'Agents' },
    { path: '/bootstrap', label: 'Bootstrap' },
    { path: '/settings', label: 'Settings' },
  ];

  useEffect(() => {
    if (currentProject?.id) {
      loadFiles(currentProject.id);
    }
  }, [currentProject?.id, loadFiles]);

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'text-success bg-success/10';
      case 'pending': return 'text-warning bg-warning/10';
      case 'processing': return 'text-brand-500 bg-brand-500/10';
      case 'error': return 'text-danger bg-danger/10';
      default: return 'text-textMuted bg-surface-2';
    }
  };

  return (
    <PageLayout sidebarItems={sidebarItems} showProjectSelector={true} headerTitle="Knowledge Files">
      <Container maxWidth="2xl" className="py-8">
        {!currentProject && !loading && (
          <Card>
            <CardContent className="p-12 text-center">
              <FileText className="w-12 h-12 text-textMuted mx-auto mb-4 opacity-50" />
              <h2 className="text-xl font-semibold text-text mb-2">Select a Project</h2>
              <p className="text-textMuted">Choose a project from the dropdown above to view its knowledge files.</p>
            </CardContent>
          </Card>
        )}

        {loading && (
          <div className="flex flex-col items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-brand-500 mb-4" />
            <p className="text-textMuted">Loading knowledge files...</p>
          </div>
        )}

        {error && (
          <Card className="mb-6">
            <CardContent className="p-6">
              <div className="flex items-center space-x-3">
                <AlertCircle className="w-5 h-5 text-danger" />
                <p className="font-medium text-text">{error}</p>
              </div>
            </CardContent>
          </Card>
        )}

        {!loading && !error && currentProject && files.length === 0 && (
          <Card>
            <CardContent className="p-12 text-center">
              <FileText className="w-12 h-12 text-textMuted mx-auto mb-4 opacity-50" />
              <h2 className="text-xl font-semibold text-text mb-2">No Knowledge Files</h2>
              <p className="text-textMuted">This project doesn't have any knowledge files yet.</p>
            </CardContent>
          </Card>
        )}

        {!loading && !error && files.length > 0 && (
          <div className="space-y-4">
            {files.map((file) => (
              <Card key={file.id} className="hover:border-brand-500/30 transition-colors cursor-pointer">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-3 flex-1">
                      <FileText className="w-5 h-5 text-brand-500 mt-1" />
                      <div className="flex-1 min-w-0">
                        <h3 className="text-lg font-semibold text-text truncate">{file.name}</h3>
                        <div className="flex items-center space-x-3 mt-1 text-sm text-textMuted">
                          <span>{formatFileSize(file.size)}</span>
                          <span>•</span>
                          <span>{formatDate(file.updated_at)}</span>
                        </div>
                      </div>
                    </div>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(file.status)}`}>
                      {file.status}
                    </span>
                  </div>
                </CardHeader>
              </Card>
            ))}
          </div>
        )}
      </Container>
    </PageLayout>
  );
};

