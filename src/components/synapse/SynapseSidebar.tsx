import { AlertCircle, Brain, CheckCircle, Clock, FileText, Lightbulb, Merge, MessageSquare, PlusCircle, Settings, TrendingUp } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigation } from '../../contexts/NavigationContext';
import { useProject } from '../../contexts/ProjectContext';
import { supabase } from '../../services/supabase';
import { SynapseBootstrapModal } from './SynapseBootstrapModal';

interface SynapseAction {
  id: string;
  type: 'merge' | 'create' | 'update' | 'link' | 'insight';
  title: string;
  description: string;
  confidence: number;
  status: 'pending' | 'approved' | 'rejected' | 'completed';
  created_at: string;
  action_data?: any;
}

interface SynapseSuggestion {
  id: string;
  suggestion_type: string;
  title: string;
  description: string;
  confidence_score: number;
  status: string;
  created_at: string;
  action_data?: any;
}

interface SynapseInsight {
  id: string;
  insight_type: string;
  title: string;
  content: string;
  confidence_score: number;
  created_at: string;
}

export const SynapseSidebar: React.FC = () => {
  const { currentProject } = useProject();
  const { user } = useAuth();
  const { navigateToTestDashboard } = useNavigation();
  const [actions, setActions] = useState<SynapseAction[]>([]);
  const [suggestions, setSuggestions] = useState<SynapseSuggestion[]>([]);
  const [insights, setInsights] = useState<SynapseInsight[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedAction, setSelectedAction] = useState<SynapseAction | null>(null);
  const [activeTab, setActiveTab] = useState<'actions' | 'suggestions' | 'insights'>('actions');
  const [showBootstrap, setShowBootstrap] = useState(false);
  const [bootstrapPrompt, setBootstrapPrompt] = useState('');

  // Load Synapse data
  const loadSynapseData = async () => {
    if (!currentProject || !user) return;

    setLoading(true);
    try {
      // Load pending actions
      const { data: actionsData, error: actionsError } = await supabase
        .rpc('get_pending_synapse_actions' as any, {
          project_id_param: currentProject.id,
          action_type_filter: null,
          limit_count: 10
        });

      if (!actionsError && actionsData && Array.isArray(actionsData)) {
        setActions(actionsData.map((action: any) => ({
          id: action.id,
          type: action.action_type,
          title: action.title,
          description: action.description,
          confidence: action.confidence_score,
          status: action.status,
          created_at: action.created_at,
          action_data: action.action_data
        })));
      }

      // Load suggestions
      const { data: suggestionsData, error: suggestionsError } = await supabase
        .rpc('get_synapse_suggestions' as any, {
          project_id_param: currentProject.id,
          suggestion_type_filter: null,
          status_filter: null,
          limit_count: 10,
          offset_count: 0
        });

      if (!suggestionsError && suggestionsData && Array.isArray(suggestionsData)) {
        setSuggestions(suggestionsData.map((suggestion: any) => ({
          id: suggestion.id,
          suggestion_type: suggestion.suggestion_type,
          title: suggestion.title,
          description: suggestion.description,
          confidence_score: suggestion.confidence_score,
          status: suggestion.status,
          created_at: suggestion.created_at,
          action_data: suggestion.action_data
        })));
      }

      // Load insights
      const { data: insightsData, error: insightsError } = await supabase
        .rpc('get_synapse_insights' as any, {
          project_id_param: currentProject.id,
          insight_type_filter: null,
          limit_count: 10
        });

      if (!insightsError && insightsData && Array.isArray(insightsData)) {
        setInsights(insightsData.map((insight: any) => ({
          id: insight.id,
          insight_type: insight.insight_type,
          title: insight.title,
          content: insight.content,
          confidence_score: insight.confidence_score,
          created_at: insight.created_at
        })));
      }

    } catch (error) {
      console.error('Error loading Synapse data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Load data on mount and when project changes
  useEffect(() => {
    loadSynapseData();
  }, [currentProject, user]);

  // Auto-refresh every 30 seconds
  useEffect(() => {
    const interval = setInterval(loadSynapseData, 30000);
    return () => clearInterval(interval);
  }, [currentProject, user]);

  const handleActionApprove = async (actionId: string) => {
    try {
      const { error } = await supabase
        .rpc('approve_synapse_action' as any, {
          action_id_param: actionId,
          user_id_param: user?.id
        });

      if (!error) {
        setActions(prev => prev.map(action =>
          action.id === actionId ? { ...action, status: 'approved' } : action
        ));
      }
    } catch (error) {
      console.error('Error approving action:', error);
    }
  };

  const handleActionReject = async (actionId: string) => {
    try {
      const { error } = await supabase
        .rpc('reject_synapse_action' as any, {
          action_id_param: actionId,
          user_id_param: user?.id
        });

      if (!error) {
        setActions(prev => prev.map(action =>
          action.id === actionId ? { ...action, status: 'rejected' } : action
        ));
      }
    } catch (error) {
      console.error('Error rejecting action:', error);
    }
  };

  const getActionIcon = (type: string) => {
    switch (type) {
      case 'merge': return <Merge size={16} className="text-blue-600" />;
      case 'create': return <FileText size={16} className="text-green-600" />;
      case 'update': return <TrendingUp size={16} className="text-yellow-600" />;
      case 'link': return <MessageSquare size={16} className="text-purple-600" />;
      case 'insight': return <Lightbulb size={16} className="text-orange-600" />;
      default: return <Brain size={16} className="text-gray-600" />;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending': return <Clock size={14} className="text-yellow-600" />;
      case 'approved': return <CheckCircle size={14} className="text-green-600" />;
      case 'rejected': return <AlertCircle size={14} className="text-red-600" />;
      case 'completed': return <CheckCircle size={14} className="text-blue-600" />;
      default: return <Clock size={14} className="text-gray-600" />;
    }
  };

  if (!currentProject) {
    return (
      <div className="w-80 bg-white border-l border-gray-200 h-full flex items-center justify-center">
        <p className="text-gray-500">Select a project to view Synapse insights</p>
      </div>
    );
  }

  return (
    <div className="w-80 bg-white border-l border-gray-200 h-full flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center space-x-2">
          <Brain size={20} className="text-purple-600" />
          <h2 className="text-lg font-semibold text-gray-900">Synapse AI</h2>
        </div>
        <p className="text-sm text-gray-600 mt-1">
          Your intelligent project assistant
        </p>
        {/* Bootstrap CTA */}
        <div className="mt-3">
          <label className="text-xs text-gray-500">Bootstrap a new project</label>
          <textarea className="mt-1 w-full border rounded px-2 py-1 text-sm" rows={3} placeholder="Describe your project..."
            value={bootstrapPrompt} onChange={e => setBootstrapPrompt(e.target.value)} />
          <button
            className="mt-2 inline-flex items-center gap-1 px-3 py-1.5 rounded bg-purple-600 text-white disabled:opacity-60"
            disabled={!bootstrapPrompt.trim() || !user}
            onClick={() => setShowBootstrap(true)}
          >
            <PlusCircle size={14} /> Generate Blueprint
          </button>
        </div>

        {/* Test Dashboard Button */}
        <div className="mt-3 pt-3 border-t border-gray-200">
          <button
            onClick={navigateToTestDashboard}
            className="w-full inline-flex items-center gap-2 px-3 py-2 rounded bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
          >
            <Settings size={16} />
            <span className="text-sm font-medium">Test Dashboard</span>
          </button>
          <p className="text-xs text-gray-500 mt-1">
            Debug backend functionality
          </p>
          <a
            href="/test/synapse-knowledge-chat"
            className="mt-2 w-full inline-flex items-center gap-2 px-3 py-2 rounded bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
          >
            <Settings size={16} />
            <span className="text-sm font-medium">Synapse Chat Test</span>
          </a>
          <p className="text-xs text-gray-500 mt-1">
            Test knowledge chatbot + uploads
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200">
        <button
          onClick={() => setActiveTab('actions')}
          className={`flex-1 px-4 py-2 text-sm font-medium ${activeTab === 'actions'
            ? 'text-purple-600 border-b-2 border-purple-600'
            : 'text-gray-600 hover:text-gray-900'
            }`}
        >
          Actions ({actions.length})
        </button>
        <button
          onClick={() => setActiveTab('suggestions')}
          className={`flex-1 px-4 py-2 text-sm font-medium ${activeTab === 'suggestions'
            ? 'text-purple-600 border-b-2 border-purple-600'
            : 'text-gray-600 hover:text-gray-900'
            }`}
        >
          Suggestions ({suggestions.length})
        </button>
        <button
          onClick={() => setActiveTab('insights')}
          className={`flex-1 px-4 py-2 text-sm font-medium ${activeTab === 'insights'
            ? 'text-purple-600 border-b-2 border-purple-600'
            : 'text-gray-600 hover:text-gray-900'
            }`}
        >
          Insights ({insights.length})
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="p-4 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto"></div>
            <p className="text-sm text-gray-600 mt-2">Loading Synapse data...</p>
          </div>
        ) : (
          <div className="p-4 space-y-3">
            {activeTab === 'actions' && (
              <>
                {actions.length === 0 ? (
                  <div className="text-center py-8">
                    <Brain size={32} className="text-gray-300 mx-auto mb-2" />
                    <p className="text-sm text-gray-500">No pending actions</p>
                    <p className="text-xs text-gray-400 mt-1">
                      Synapse will suggest actions as you work
                    </p>
                  </div>
                ) : (
                  actions.map((action) => (
                    <div
                      key={action.id}
                      className="p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer"
                      onClick={() => setSelectedAction(action)}
                    >
                      <div className="flex items-start space-x-3">
                        {getActionIcon(action.type)}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-2 mb-1">
                            <h4 className="text-sm font-medium text-gray-900 truncate">
                              {action.title}
                            </h4>
                            {getStatusIcon(action.status)}
                          </div>
                          <p className="text-xs text-gray-600 line-clamp-2">
                            {action.description}
                          </p>
                          <div className="flex items-center justify-between mt-2">
                            <span className="text-xs text-gray-500">
                              {(action.confidence * 100).toFixed(0)}% confidence
                            </span>
                            <span className="text-xs text-gray-400">
                              {new Date(action.created_at).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </>
            )}

            {activeTab === 'suggestions' && (
              <>
                {suggestions.length === 0 ? (
                  <div className="text-center py-8">
                    <Lightbulb size={32} className="text-gray-300 mx-auto mb-2" />
                    <p className="text-sm text-gray-500">No suggestions yet</p>
                    <p className="text-xs text-gray-400 mt-1">
                      Upload files to get AI suggestions
                    </p>
                  </div>
                ) : (
                  suggestions.map((suggestion) => (
                    <div
                      key={suggestion.id}
                      className="p-3 border border-gray-200 rounded-lg hover:bg-gray-50"
                    >
                      <div className="flex items-start space-x-3">
                        <Lightbulb size={16} className="text-yellow-600 mt-0.5" />
                        <div className="flex-1 min-w-0">
                          <h4 className="text-sm font-medium text-gray-900 mb-1">
                            {suggestion.title}
                          </h4>
                          <p className="text-xs text-gray-600 line-clamp-2">
                            {suggestion.description}
                          </p>
                          <div className="flex items-center justify-between mt-2">
                            <span className="text-xs text-gray-500">
                              {(suggestion.confidence_score * 100).toFixed(0)}% confidence
                            </span>
                            <span className="text-xs text-gray-400">
                              {new Date(suggestion.created_at).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </>
            )}

            {activeTab === 'insights' && (
              <>
                {insights.length === 0 ? (
                  <div className="text-center py-8">
                    <TrendingUp size={32} className="text-gray-300 mx-auto mb-2" />
                    <p className="text-sm text-gray-500">No insights yet</p>
                    <p className="text-xs text-gray-400 mt-1">
                      Start conversations to generate insights
                    </p>
                  </div>
                ) : (
                  insights.map((insight) => (
                    <div
                      key={insight.id}
                      className="p-3 border border-gray-200 rounded-lg hover:bg-gray-50"
                    >
                      <div className="flex items-start space-x-3">
                        <TrendingUp size={16} className="text-blue-600 mt-0.5" />
                        <div className="flex-1 min-w-0">
                          <h4 className="text-sm font-medium text-gray-900 mb-1">
                            {insight.title}
                          </h4>
                          <p className="text-xs text-gray-600 line-clamp-3">
                            {insight.content}
                          </p>
                          <div className="flex items-center justify-between mt-2">
                            <span className="text-xs text-gray-500">
                              {(insight.confidence_score * 100).toFixed(0)}% confidence
                            </span>
                            <span className="text-xs text-gray-400">
                              {new Date(insight.created_at).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Action Detail Modal */}
      {selectedAction && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2">
                {getActionIcon(selectedAction.type)}
                <h3 className="text-lg font-semibold text-gray-900">
                  {selectedAction.title}
                </h3>
              </div>
              <button
                onClick={() => setSelectedAction(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                ×
              </button>
            </div>

            <div className="mb-4">
              <p className="text-sm text-gray-600 mb-3">
                {selectedAction.description}
              </p>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">
                  Confidence: {(selectedAction.confidence * 100).toFixed(0)}%
                </span>
                <span className="text-gray-500">
                  {new Date(selectedAction.created_at).toLocaleString()}
                </span>
              </div>
            </div>

            {selectedAction.status === 'pending' && (
              <div className="flex space-x-3">
                <button
                  onClick={() => {
                    handleActionApprove(selectedAction.id);
                    setSelectedAction(null);
                  }}
                  className="flex-1 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
                >
                  Approve
                </button>
                <button
                  onClick={() => {
                    handleActionReject(selectedAction.id);
                    setSelectedAction(null);
                  }}
                  className="flex-1 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors"
                >
                  Reject
                </button>
              </div>
            )}

            {selectedAction.status !== 'pending' && (
              <div className="text-center">
                <span className={`text-sm font-medium ${selectedAction.status === 'approved' ? 'text-green-600' :
                  selectedAction.status === 'rejected' ? 'text-red-600' :
                    'text-blue-600'
                  }`}>
                  {selectedAction.status.charAt(0).toUpperCase() + selectedAction.status.slice(1)}
                </span>
              </div>
            )}
          </div>
        </div>
      )}
      {/* Bootstrap Modal */}
      <SynapseBootstrapModal
        open={showBootstrap}
        initialPrompt={bootstrapPrompt}
        onClose={() => setShowBootstrap(false)}
      />
    </div>
  );
};
