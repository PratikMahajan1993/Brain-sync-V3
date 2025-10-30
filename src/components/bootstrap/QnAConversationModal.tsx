import { AlertCircle, ArrowLeft, Loader2, Send } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ConversationalAIService } from '../../services/ConversationalAIService';
import { ConversationStrategyService } from '../../services/ConversationStrategyService';
import { FunctionCallingAIService } from '../../services/FunctionCallingAIService';
import { QnABootstrapService } from '../../services/QnABootstrapService';
import { CapturedData, ConfirmationState, ConversationState, Message, QnASession } from '../../types/qna-bootstrap';
import { DataConfirmationCard } from './DataConfirmationCard';
import { FeasibilityAssessmentModal } from './FeasibilityAssessmentModal';
import { ProjectInformationViewer } from './ProjectInformationViewer';

export const QnAConversationModal: React.FC = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();

  // State management
  const [session, setSession] = useState<QnASession | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [completeness, setCompleteness] = useState(0);
  const [canProceedToBlueprint, setCanProceedToBlueprint] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [conversationState, setConversationState] = useState<ConversationState>('greeting');
  const [feasibilityAssessment] = useState<any>(null);
  const [showFeasibilityModal, setShowFeasibilityModal] = useState(false);

  // New state for enhanced functionality
  const [pendingConfirmations, setPendingConfirmations] = useState<Map<string, ConfirmationState>>(new Map());
  const [recentlyUpdatedFields, setRecentlyUpdatedFields] = useState<Set<keyof CapturedData>>(new Set());
  const [isProcessingFunctionCalls, setIsProcessingFunctionCalls] = useState(false);

  // Load session on mount
  useEffect(() => {
    if (sessionId) {
      loadSession();
    }
  }, [sessionId]);

  const loadSession = async () => {
    if (!sessionId) return;

    try {
      const sessionData = await QnABootstrapService.getSession(sessionId);
      if (sessionData) {
        setSession(sessionData);
        setMessages(sessionData.conversation_history);
        setConversationState(sessionData.conversation_state || 'greeting');
        await updateCompletenessWithSession(sessionData);

        // Update conversation strategy based on current state
        const messageCount = sessionData.conversation_history.filter(m => m.role === 'user').length;
        try {
          await ConversationStrategyService.determineApproach(
            sessionData.conversation_history || [],
            sessionData.captured_data,
            sessionData.conversation_state || 'greeting',
            messageCount
          );
        } catch (strategyError) {
          console.error('Error determining conversation strategy during load:', strategyError);
          // Continue without strategy update - this is not critical for session loading
        }
      }
    } catch (err) {
      setError('Failed to load session');
      console.error('Load session error:', err);
    }
  };

  const updateCompletenessWithSession = async (sessionData: QnASession) => {
    try {
      const assessment = await ConversationalAIService.assessCompleteness(sessionData.captured_data);
      setCompleteness(assessment.percentage);
      setCanProceedToBlueprint(assessment.canProceed);
    } catch (err) {
      console.error('Failed to assess completeness:', err);
    }
  };

  const handleSendMessage = async () => {
    if (!session || !input.trim() || isLoading || isProcessingFunctionCalls) return;

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date(),
    };

    // Add user message immediately
    setMessages(prev => [...prev, userMessage]);
    await QnABootstrapService.addMessage(sessionId!, userMessage);

    // Clear input
    setInput('');

    // Process with function calling
    await processUserInputWithFunctionCalling(input.trim());
  };

  const generateAIResponse = async () => {
    if (!session) return;

    setIsLoading(true);
    setIsStreaming(true);
    setError(null);

    const aiMessageId = crypto.randomUUID();
    const aiMessage: Message = {
      id: aiMessageId,
      role: 'assistant',
      content: '',
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, aiMessage]);

    try {
      await ConversationalAIService.generateResponse(
        messages,
        session.captured_data,
        conversationState,
        (chunk) => {
          setMessages(prev =>
            prev.map(msg =>
              msg.id === aiMessageId
                ? { ...msg, content: msg.content + chunk }
                : msg
            )
          );
        },
        async (fullResponse) => {
          // Update the message with final content
          setMessages(prev =>
            prev.map(msg =>
              msg.id === aiMessageId
                ? { ...msg, content: fullResponse }
                : msg
            )
          );

          // Save to database
          const finalMessage = { ...aiMessage, content: fullResponse };
          await QnABootstrapService.addMessage(sessionId!, finalMessage);

          // Check if we should transition states
          await checkConversationStateTransition();
        },
        (error) => {
          console.error('Streaming error:', error);
          setError(error.message);
          setMessages(prev => prev.filter(msg => msg.id !== aiMessageId));
        }
      );
    } catch (err) {
      console.error('Failed to generate AI response:', err);
      setError('Failed to generate AI response');
      setMessages(prev => prev.filter(msg => msg.id !== aiMessageId));
    } finally {
      setIsLoading(false);
      setIsStreaming(false);
    }
  };


  const checkConversationStateTransition = async () => {
    if (!session) return;

    try {
      const assessment = await ConversationalAIService.assessCompleteness(session.captured_data);

      if (assessment.canProceed && conversationState !== 'ready_for_blueprint') {
        setConversationState('ready_for_blueprint');
        await QnABootstrapService.updateSession(sessionId!, {
          conversation_state: 'ready_for_blueprint'
        });
      } else if (!assessment.canProceed && conversationState === 'greeting') {
        setConversationState('gathering_basics');
        await QnABootstrapService.updateSession(sessionId!, {
          conversation_state: 'gathering_basics'
        });
      }
    } catch (err) {
      console.error('Failed to check conversation state transition:', err);
    }
  };

  const handleProceedToBlueprint = async () => {
    if (!session) return;

    try {
      setIsLoading(true);
      setError(null);

      // Generate project blueprint
      await QnABootstrapService.generateBlueprint(
        sessionId!,
        (chunk: string) => {
          // Handle streaming blueprint generation
          console.log('Blueprint chunk:', chunk);
        },
        async () => {
          // Navigate to blueprint review page
          navigate(`/bootstrap/review/${sessionId}`);
        },
        (error: Error) => {
          console.error('Blueprint generation error:', error);
          setError('Failed to generate project blueprint');
        }
      );
    } catch (err) {
      console.error('Failed to proceed to blueprint:', err);
      setError('Failed to proceed to blueprint');
    } finally {
      setIsLoading(false);
    }
  };

  // New enhanced functions for function calling and confirmations
  const processUserInputWithFunctionCalling = async (userInput: string) => {
    if (!session) return;

    setIsProcessingFunctionCalls(true);
    setError(null);

    try {
      console.log('Processing user input with function calling:', userInput);

      const result = await FunctionCallingAIService.processUserInputWithFunctionCalling(
        messages,
        session.captured_data,
        userInput,
        conversationState
      );

      console.log('Function calling result:', result);

      // Update captured data if any was extracted
      if (Object.keys(result.extractedData).length > 0) {
        const updatedCapturedData = { ...session.captured_data, ...result.extractedData };

        // Update session with new captured data
        await QnABootstrapService.updateSession(sessionId!, {
          captured_data: updatedCapturedData
        });

        setSession(prev => prev ? { ...prev, captured_data: updatedCapturedData } : null);

        // Track recently updated fields for animation
        const updatedFields = new Set<keyof CapturedData>();
        Object.keys(result.extractedData).forEach(key => {
          updatedFields.add(key as keyof CapturedData);
        });
        setRecentlyUpdatedFields(updatedFields);

        // Clear animation after 3 seconds
        setTimeout(() => setRecentlyUpdatedFields(new Set()), 3000);

        // Update completeness
        await updateCompletenessWithSession({ ...session, captured_data: updatedCapturedData });
      }

      // Handle confirmations if needed
      if (result.shouldConfirm && result.functionCalls.length > 0) {
        const confirmations = new Map<string, ConfirmationState>();

        result.functionCalls.forEach((call) => {
          if (call.field && call.value && call.confidence > 0.7) {
            const confirmationId = crypto.randomUUID();
            confirmations.set(confirmationId, {
              id: confirmationId,
              field: call.field,
              value: call.value,
              confidence: call.confidence,
              message: result.confirmationMessage || `I captured "${call.value}" as your ${call.field}. Is that correct?`,
              timestamp: new Date(),
              status: 'pending'
            });
          }
        });

        setPendingConfirmations(confirmations);
      }

      // Generate AI response
      await generateAIResponseWithStrategy(result.aiResponse);

      // Handle state transition
      await handleStateTransition();

    } catch (err) {
      console.error('Function calling error:', err);
      setError('Failed to process your message. Please try again.');

      // Fallback to regular AI response
      await generateAIResponse();
    } finally {
      setIsProcessingFunctionCalls(false);
    }
  };

  const generateAIResponseWithStrategy = async (aiResponse?: string) => {
    if (!session) return;

    setIsLoading(true);
    setIsStreaming(true);
    setError(null);

    const aiMessageId = crypto.randomUUID();
    const aiMessage: Message = {
      id: aiMessageId,
      role: 'assistant',
      content: '',
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, aiMessage]);

    try {
      if (aiResponse) {
        // Use the response from function calling
        setMessages(prev =>
          prev.map(msg =>
            msg.id === aiMessageId
              ? { ...msg, content: aiResponse }
              : msg
          )
        );
        await QnABootstrapService.addMessage(sessionId!, {
          ...aiMessage,
          content: aiResponse,
        });
      } else {
        // Use AI to generate the next question based on current context
        try {
          const assessment = await ConversationalAIService.assessCompleteness(session.captured_data);
          const aiGeneratedQuestion = await ConversationStrategyService.generateNextQuestion(
            messages,
            session.captured_data,
            conversationState,
            assessment.missingFields
          );

          console.log('AI Generated Question:', aiGeneratedQuestion);

          // Use the AI-generated question as the response
          setMessages(prev =>
            prev.map(msg =>
              msg.id === aiMessageId
                ? { ...msg, content: aiGeneratedQuestion }
                : msg
            )
          );

          await QnABootstrapService.addMessage(sessionId!, {
            ...aiMessage,
            content: aiGeneratedQuestion,
          });

          await checkConversationStateTransition();
        } catch (aiError) {
          console.error('AI question generation failed, using fallback:', aiError);

          // Fallback to traditional response generation
          await ConversationalAIService.generateResponse(
            messages,
            session.captured_data,
            conversationState,
            (chunk) => {
              setMessages(prev =>
                prev.map(msg =>
                  msg.id === aiMessageId
                    ? { ...msg, content: msg.content + chunk }
                    : msg
                )
              );
            },
            async (fullResponse) => {
              setMessages(prev =>
                prev.map(msg =>
                  msg.id === aiMessageId
                    ? { ...msg, content: fullResponse }
                    : msg
                )
              );
              await QnABootstrapService.addMessage(sessionId!, {
                ...aiMessage,
                content: fullResponse,
              });
              await checkConversationStateTransition();
            },
            (error) => {
              console.error('AI response error:', error);
              setError('Failed to generate response');
              setMessages(prev =>
                prev.map(msg =>
                  msg.id === aiMessageId
                    ? { ...msg, content: 'Sorry, I encountered an error. Please try again.' }
                    : msg
                )
              );
            }
          );
        }
      }
    } catch (err) {
      console.error('Generate AI response error:', err);
      setError('Failed to generate response');
    } finally {
      setIsLoading(false);
      setIsStreaming(false);
    }
  };

  const handleStateTransition = async () => {
    if (!session) return;

    try {
      const assessment = await ConversationalAIService.assessCompleteness(session.captured_data);
      const messageCount = messages.filter(m => m.role === 'user').length;

      // Use AI to determine conversation strategy
      const strategy = await ConversationStrategyService.determineApproach(
        messages,
        session.captured_data,
        conversationState,
        messageCount
      );

      console.log('AI Strategy:', strategy);

      // Use AI to recommend state transitions
      const stateRecommendation = await ConversationStrategyService.recommendStateTransition(
        messages,
        session.captured_data,
        conversationState
      );

      console.log('AI State Recommendation:', stateRecommendation);

      // Apply AI-recommended state transition if confidence is high enough
      if (stateRecommendation.confidence > 0.7 &&
        stateRecommendation.recommendedState !== conversationState) {

        console.log(`Transitioning from ${conversationState} to ${stateRecommendation.recommendedState}`);

        setConversationState(stateRecommendation.recommendedState);

        // Update session with new state
        await QnABootstrapService.updateSession(sessionId!, {
          conversation_state: stateRecommendation.recommendedState
        });

        // Handle special state transitions
        if (stateRecommendation.recommendedState === 'ready_for_blueprint') {
          setCanProceedToBlueprint(true);
        }
      }

      // Fallback to traditional logic if AI confidence is low
      if (stateRecommendation.confidence <= 0.7) {
        console.log('AI confidence low, using fallback state logic');

        if (assessment.canProceed && conversationState !== 'ready_for_blueprint') {
          setConversationState('ready_for_blueprint');
          setCanProceedToBlueprint(true);
          await QnABootstrapService.updateSession(sessionId!, {
            conversation_state: 'ready_for_blueprint'
          });
        } else if (assessment.percentage >= 70 && conversationState !== 'confirming_completeness') {
          setConversationState('confirming_completeness');
          await QnABootstrapService.updateSession(sessionId!, {
            conversation_state: 'confirming_completeness'
          });
        } else if (assessment.percentage >= 30 && conversationState === 'greeting') {
          setConversationState('gathering_basics');
          await QnABootstrapService.updateSession(sessionId!, {
            conversation_state: 'gathering_basics'
          });
        }
      }

    } catch (error) {
      console.error('Error in AI state transition:', error);

      // Fallback to basic state logic if AI fails
      try {
        const assessment = await ConversationalAIService.assessCompleteness(session.captured_data);

        if (assessment.canProceed && conversationState !== 'ready_for_blueprint') {
          setConversationState('ready_for_blueprint');
          setCanProceedToBlueprint(true);
          await QnABootstrapService.updateSession(sessionId!, {
            conversation_state: 'ready_for_blueprint'
          });
        }
      } catch (fallbackError) {
        console.error('Fallback state transition also failed:', fallbackError);
      }
    }
  };

  const handleConfirmData = (confirmationId: string) => {
    const confirmation = pendingConfirmations.get(confirmationId);
    if (!confirmation) return;

    // Update confirmation status
    setPendingConfirmations(prev => {
      const updated = new Map(prev);
      updated.set(confirmationId, { ...confirmation, status: 'confirmed' });
      return updated;
    });

    // Remove from pending after a delay
    setTimeout(() => {
      setPendingConfirmations(prev => {
        const updated = new Map(prev);
        updated.delete(confirmationId);
        return updated;
      });
    }, 2000);
  };

  const handleEditData = (confirmationId: string, newValue: any) => {
    const confirmation = pendingConfirmations.get(confirmationId);
    if (!confirmation) return;

    // Update the captured data with the edited value
    const updatedCapturedData = { ...session!.captured_data, [confirmation.field]: newValue };

    QnABootstrapService.updateSession(sessionId!, {
      captured_data: updatedCapturedData
    });

    setSession(prev => prev ? { ...prev, captured_data: updatedCapturedData } : null);

    // Update confirmation status
    setPendingConfirmations(prev => {
      const updated = new Map(prev);
      updated.set(confirmationId, { ...confirmation, status: 'edited', value: newValue });
      return updated;
    });

    // Remove from pending after a delay
    setTimeout(() => {
      setPendingConfirmations(prev => {
        const updated = new Map(prev);
        updated.delete(confirmationId);
        return updated;
      });
    }, 2000);
  };

  const handleRejectData = (confirmationId: string) => {
    // Simply remove the confirmation without updating data
    setPendingConfirmations(prev => {
      const updated = new Map(prev);
      updated.delete(confirmationId);
      return updated;
    });
  };

  const handleBackToProjects = () => {
    navigate('/');
  };

  if (!session) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading session...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button
              onClick={handleBackToProjects}
              className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors"
            >
              <ArrowLeft className="h-5 w-5" />
              <span>Back to Project Selection</span>
            </button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Project Consultation</h1>
              <p className="text-gray-600">Let's build your project together</p>
            </div>
          </div>
          <div className="text-sm text-gray-500">
            Progress: {completeness}%
          </div>
        </div>
      </div>

      <div className="flex h-[calc(100vh-80px)]">
        {/* Main Conversation Area */}
        <div className="flex-1 flex flex-col">
          {error && (
            <div className="bg-red-50 border-l-4 border-red-400 p-4 m-4">
              <div className="flex">
                <AlertCircle className="h-5 w-5 text-red-400" />
                <div className="ml-3">
                  <p className="text-sm text-red-700">{error}</p>
                </div>
              </div>
            </div>
          )}

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {messages.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-gray-400 mb-4">
                  <svg className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">Start the conversation</h3>
                <p className="text-gray-600">Tell me about your project idea and I'll help you build it step by step.</p>
              </div>
            ) : (
              messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-3xl px-4 py-2 rounded-lg ${message.role === 'user'
                      ? 'bg-blue-600 text-white'
                      : 'bg-white border border-gray-200 text-gray-900'
                      }`}
                  >
                    <p className="whitespace-pre-wrap">{message.content}</p>
                    <p className={`text-xs mt-1 ${message.role === 'user' ? 'text-blue-100' : 'text-gray-500'
                      }`}>
                      {new Date(message.timestamp).toLocaleTimeString()}
                    </p>
                  </div>
                </div>
              ))
            )}

            {isStreaming && (
              <div className="flex justify-start">
                <div className="bg-white border border-gray-200 rounded-lg px-4 py-2">
                  <div className="flex items-center space-x-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span className="text-gray-600">AI is thinking...</span>
                  </div>
                </div>
              </div>
            )}

            {/* Confirmation Cards */}
            {pendingConfirmations.size > 0 && (
              <div className="space-y-3">
                {Array.from(pendingConfirmations.values()).map((confirmation) => (
                  <DataConfirmationCard
                    key={confirmation.id}
                    field={confirmation.field}
                    value={confirmation.value}
                    confidence={confirmation.confidence}
                    onConfirm={() => handleConfirmData(confirmation.id)}
                    onEdit={(newValue) => handleEditData(confirmation.id, newValue)}
                    onReject={() => handleRejectData(confirmation.id)}
                  />
                ))}
              </div>
            )}

            {/* Processing Function Calls Indicator */}
            {isProcessingFunctionCalls && (
              <div className="flex justify-start">
                <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-2">
                  <div className="flex items-center space-x-2">
                    <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                    <span className="text-blue-700">Processing your message...</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Input Area */}
          <div className="border-t border-gray-200 bg-white p-4">
            <div className="flex space-x-4">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && handleSendMessage()}
                placeholder="Tell me about your project..."
                className="flex-1 border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                disabled={isLoading}
              />
              <button
                onClick={handleSendMessage}
                disabled={!input.trim() || isLoading || isProcessingFunctionCalls}
                className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
              >
                {isProcessingFunctionCalls ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                <span>{isProcessingFunctionCalls ? 'Processing...' : 'Send'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Sidebar - Project Information */}
        <div className="w-80 bg-white border-l border-gray-200 p-6">
          <ProjectInformationViewer
            capturedData={session.captured_data}
            completeness={completeness}
            conversationState={conversationState}
            recentlyUpdatedFields={recentlyUpdatedFields}
            onFieldClick={(field) => {
              // Handle field click for manual editing
              console.log('Field clicked:', field);
              // You could implement a modal or inline editing here
            }}
            canProceed={canProceedToBlueprint}
            onProceed={handleProceedToBlueprint}
            isLoading={isLoading || isProcessingFunctionCalls}
          />
        </div>
      </div>

      {/* Feasibility Assessment Modal */}
      {showFeasibilityModal && feasibilityAssessment && (
        <FeasibilityAssessmentModal
          isOpen={showFeasibilityModal}
          assessment={feasibilityAssessment}
          onClose={() => setShowFeasibilityModal(false)}
        />
      )}
    </div>
  );
};
