import { AlertCircle, Clock, Loader2, Plus, Rocket } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { BootstrapWizardModal } from '../components/bootstrap/BootstrapWizardModal';
import { Container } from '../components/layouts/Container';
import { PageLayout } from '../components/layouts/PageLayout';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { useAuthV2 } from '../stores/useAuthV2';

interface BootstrapSession {
  id: string;
  initial_prompt: string;
  session_status: string;
  current_step: number;
  last_activity_at: string;
  created_at: string;
}

export const BootstrapPage: React.FC = () => {
  const { user } = useAuthV2();
  const [inProgressSessions, setInProgressSessions] = useState<BootstrapSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [resumeSessionId, setResumeSessionId] = useState<string | undefined>();

  const sidebarItems = [
    { path: '/', label: 'Home' },
    { path: '/projects', label: 'Projects' },
    { path: '/knowledge', label: 'Knowledge' },
    { path: '/agents', label: 'Agents' },
    { path: '/bootstrap', label: 'Bootstrap' },
    { path: '/settings', label: 'Settings' },
  ];

  useEffect(() => {
    const loadSessions = async () => {
      if (!user) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const { BootstrapSessionService } = await import('@shared/services/BootstrapSessionService');
        const sessions = await BootstrapSessionService.getUserInProgressSessions(user.id);
        setInProgressSessions(sessions);
      } catch (err) {
        console.error('Failed to load bootstrap sessions:', err);
        setError(err instanceof Error ? err.message : 'Failed to load sessions');
      } finally {
        setLoading(false);
      }
    };

    loadSessions();
  }, [user]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) return `${diffMins} minutes ago`;
    if (diffHours < 24) return `${diffHours} hours ago`;
    return `${diffDays} days ago`;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'in_progress': return 'text-brand-500 bg-brand-500/10';
      case 'completed': return 'text-success bg-success/10';
      case 'failed': return 'text-danger bg-danger/10';
      default: return 'text-textMuted bg-surface-2';
    }
  };

  const truncatePrompt = (prompt: string, maxLength: number = 100) => {
    if (prompt.length <= maxLength) return prompt;
    return prompt.substring(0, maxLength) + '...';
  };

  return (
    <PageLayout sidebarItems={sidebarItems} headerTitle="Bootstrap">
      <Container maxWidth="2xl" className="py-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-text">Project Bootstrap</h1>
            <p className="text-textMuted mt-2">Start a new project or resume an existing bootstrap session</p>
          </div>
          <Button variant="primary" onClick={() => setIsWizardOpen(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Start New Bootstrap
          </Button>
        </div>

        {!user && !loading && (
          <Card>
            <CardContent className="p-12 text-center">
              <Rocket className="w-12 h-12 text-textMuted mx-auto mb-4 opacity-50" />
              <h2 className="text-xl font-semibold text-text mb-2">Sign In Required</h2>
              <p className="text-textMuted">Please sign in to view and manage your bootstrap sessions.</p>
            </CardContent>
          </Card>
        )}

        {loading && (
          <div className="flex flex-col items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-brand-500 mb-4" />
            <p className="text-textMuted">Loading bootstrap sessions...</p>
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

        {!loading && !error && user && inProgressSessions.length === 0 && (
          <Card>
            <CardContent className="p-12 text-center">
              <Rocket className="w-12 h-12 text-textMuted mx-auto mb-4 opacity-50" />
              <h2 className="text-xl font-semibold text-text mb-2">No Active Sessions</h2>
              <p className="text-textMuted mb-4">You don't have any bootstrap sessions in progress.</p>
              <Button variant="primary" onClick={() => setIsWizardOpen(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Start Your First Bootstrap
              </Button>
            </CardContent>
          </Card>
        )}

        {!loading && !error && inProgressSessions.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-text mb-4">In Progress Sessions</h2>
            {inProgressSessions.map((session) => (
              <Card key={session.id} className="hover:border-brand-500/30 transition-colors">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg font-semibold text-text mb-2">
                        {truncatePrompt(session.initial_prompt)}
                      </h3>
                      <div className="flex items-center space-x-4 text-sm text-textMuted">
                        <div className="flex items-center space-x-2">
                          <Clock className="w-4 h-4" />
                          <span>{formatDate(session.last_activity_at)}</span>
                        </div>
                        <span>•</span>
                        <span>Step {session.current_step}</span>
                      </div>
                    </div>
                    <span className={`px-3 py-1 rounded text-xs font-medium ${getStatusColor(session.session_status)}`}>
                      {session.session_status.replace('_', ' ')}
                    </span>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-textMuted">
                      Session ID: <span className="font-mono">{session.id.substring(0, 8)}...</span>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setResumeSessionId(session.id);
                        setIsWizardOpen(true);
                      }}
                    >
                      Resume Session
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </Container>

      {/* Bootstrap Wizard Modal */}
      <BootstrapWizardModal
        isOpen={isWizardOpen}
        onClose={() => {
          setIsWizardOpen(false);
          setResumeSessionId(undefined);
          // Reload sessions
          if (user) {
            setLoading(true);
            import('@shared/services/BootstrapSessionService').then(({ BootstrapSessionService }) => {
              BootstrapSessionService.getUserInProgressSessions(user.id)
                .then(sessions => setInProgressSessions(sessions))
                .finally(() => setLoading(false));
            });
          }
        }}
        sessionId={resumeSessionId}
      />
    </PageLayout>
  );
};

