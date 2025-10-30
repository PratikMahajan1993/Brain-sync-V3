import { AlertCircle, Bot, CheckCircle, Key, Loader2, XCircle } from 'lucide-react';
import React, { useEffect } from 'react';
import { Container } from '../components/layouts/Container';
import { PageLayout } from '../components/layouts/PageLayout';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { useAgentsV2 } from '../stores/useAgentsV2';
import { useProjectsV2 } from '../stores/useProjectsV2';

export const AgentsPage: React.FC = () => {
  const { currentProject } = useProjectsV2();
  const { agents, loading, error, loadAgents } = useAgentsV2();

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
      loadAgents(currentProject.id);
    }
  }, [currentProject?.id, loadAgents]);

  return (
    <PageLayout sidebarItems={sidebarItems} showProjectSelector={true} headerTitle="AI Agents">
      <Container maxWidth="2xl" className="py-8">
        {!currentProject && !loading && (
          <Card>
            <CardContent className="p-12 text-center">
              <Bot className="w-12 h-12 text-textMuted mx-auto mb-4 opacity-50" />
              <h2 className="text-xl font-semibold text-text mb-2">Select a Project</h2>
              <p className="text-textMuted">Choose a project from the dropdown above to view its AI agents.</p>
            </CardContent>
          </Card>
        )}

        {loading && (
          <div className="flex flex-col items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-brand-500 mb-4" />
            <p className="text-textMuted">Loading AI agents...</p>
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

        {!loading && !error && currentProject && agents.length === 0 && (
          <Card>
            <CardContent className="p-12 text-center">
              <Bot className="w-12 h-12 text-textMuted mx-auto mb-4 opacity-50" />
              <h2 className="text-xl font-semibold text-text mb-2">No AI Agents</h2>
              <p className="text-textMuted">This project doesn't have any AI agents configured yet.</p>
            </CardContent>
          </Card>
        )}

        {!loading && !error && agents.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {agents.map((agent) => (
              <Card key={agent.id} className="hover:border-brand-500/30 transition-colors">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-3 flex-1">
                      <Bot className="w-5 h-5 text-brand-500 mt-1" />
                      <div className="flex-1 min-w-0">
                        <h3 className="text-lg font-semibold text-text truncate">{agent.name}</h3>
                        <p className="text-sm text-textMuted mt-1">{agent.role}</p>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center space-x-2">
                      {agent.enabled ? (
                        <CheckCircle className="w-4 h-4 text-success" />
                      ) : (
                        <XCircle className="w-4 h-4 text-textMuted" />
                      )}
                      <span className="text-textMuted">
                        {agent.enabled ? 'Enabled' : 'Disabled'}
                      </span>
                    </div>

                    <div className="flex items-center space-x-2">
                      {agent.has_api_key ? (
                        <>
                          <Key className="w-4 h-4 text-success" />
                          <span className="text-textMuted text-xs">API Key Set</span>
                        </>
                      ) : (
                        <>
                          <Key className="w-4 h-4 text-warning" />
                          <span className="text-textMuted text-xs">No API Key</span>
                        </>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </Container>
    </PageLayout>
  );
};

