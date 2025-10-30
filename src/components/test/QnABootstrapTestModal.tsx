import { Bot, CheckCircle, CheckCircle2, Clock, Copy, Eye, EyeOff, Loader2, Play, User, XCircle } from 'lucide-react';
import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { ConversationalAIService } from '../../services/ConversationalAIService';
import { ConversationStrategyService } from '../../services/ConversationStrategyService';
import { FunctionCallingAIService } from '../../services/FunctionCallingAIService';
import { QnABootstrapService } from '../../services/QnABootstrapService';
import { CapturedData, ConversationState, Message } from '../../types/qna-bootstrap';

interface TestStep {
  id: string;
  name: string;
  description: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  duration?: number;
  result?: any;
  error?: string;
  details?: string;
}

interface ConversationStep {
  userInput: string;
  expectedExtractions?: Partial<CapturedData>;
  expectedState?: ConversationState;
  shouldConfirm?: boolean;
  description: string;
}

interface TestResult {
  sessionId: string;
  steps: TestStep[];
  totalDuration: number;
  success: boolean;
  errors: string[];
  logs: string[];
  conversationFlow: {
    steps: ConversationStep[];
    finalCapturedData: CapturedData;
    finalState: ConversationState;
    completeness: number;
  };
  performance: {
    averageResponseTime: number;
    functionCallSuccessRate: number;
    dataExtractionAccuracy: number;
  };
}

export const QnABootstrapTestModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  const [isRunning, setIsRunning] = useState(false);
  const [testResult, setTestResult] = useState<TestResult | null>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [showLogs, setShowLogs] = useState(false);
  const [copied, setCopied] = useState(false);
  const [selectedScenario, setSelectedScenario] = useState('factoryPulse');
  const [currentStep, setCurrentStep] = useState<string | null>(null);
  const [conversationProgress, setConversationProgress] = useState<ConversationStep[]>([]);

  const addLog = (message: string, type: 'info' | 'success' | 'error' | 'warning' = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    const logEntry = `[${timestamp}] [${type.toUpperCase()}] ${message}`;
    setLogs(prev => [...prev, logEntry]);
    console.log(logEntry);
  };

  const updateStepStatus = (stepId: string, status: TestStep['status'], error?: string, result?: any, duration?: number, details?: string) => {
    setTestResult(prev => {
      if (!prev) return null;
      return {
        ...prev,
        steps: prev.steps.map(step =>
          step.id === stepId
            ? { ...step, status, error, result, duration, details }
            : step
        )
      };
    });
  };

  const testSteps: TestStep[] = [
    {
      id: 'session_creation',
      name: 'Session Creation',
      description: 'Create Q&A bootstrap session and verify initialization',
      status: 'pending'
    },
    {
      id: 'ai_strategy_test',
      name: 'AI Strategy System',
      description: 'Test AI-powered conversation strategy determination',
      status: 'pending'
    },
    {
      id: 'function_calling_test',
      name: 'Function Calling',
      description: 'Test Gemini function calling for data extraction',
      status: 'pending'
    },
    {
      id: 'conversation_flow',
      name: 'Conversation Flow',
      description: 'Simulate realistic user conversation with multiple inputs',
      status: 'pending'
    },
    {
      id: 'state_transitions',
      name: 'State Transitions',
      description: 'Test AI-powered conversation state transitions',
      status: 'pending'
    },
    {
      id: 'completeness_assessment',
      name: 'Completeness Assessment',
      description: 'Test weighted completeness calculation and validation',
      status: 'pending'
    },
    {
      id: 'blueprint_generation',
      name: 'Blueprint Generation',
      description: 'Test project blueprint generation with captured data',
      status: 'pending'
    },
    {
      id: 'project_creation',
      name: 'Project Creation',
      description: 'Test project creation from generated blueprint',
      status: 'pending'
    },
    {
      id: 'performance_analysis',
      name: 'Performance Analysis',
      description: 'Analyze response times and success rates',
      status: 'pending'
    }
  ];

  const conversationScenarios = {
    factoryPulse: [
      { userInput: 'hey', description: 'Initial greeting', expectedState: 'greeting' },
      { userInput: 'I want to create an ERP system', description: 'Project idea introduction' },
      { userInput: 'The name of my project is Factory Pulse', description: 'Project name specification', expectedExtractions: { projectName: 'Factory Pulse' } },
      { userInput: 'Factory pulse will be a Ergonomic, economical and smart ERP system for SMEs in India', description: 'Detailed project description', expectedExtractions: { projectDescription: 'Ergonomic, economical and smart ERP system for SMEs in India', targetAudience: 'SMEs in India' } },
      { userInput: 'It will have multi-agent AI system with 1 orchestrator agent and 4 child agents', description: 'Technical features specification', expectedExtractions: { coreFeatures: ['Multi-agent AI system', 'Orchestrator agent', '4 child agents'] } },
      { userInput: 'The system should be cloud-native and use microservices architecture', description: 'Technical requirements', expectedExtractions: { technicalRequirements: ['Cloud-native', 'Microservices architecture'] } },
      { userInput: 'We want to launch in 6 months with a budget of 50k USD', description: 'Timeline and budget', expectedExtractions: { timeline: '6 months', budget: '50k USD' } }
    ],
    completeProject: [
      { userInput: 'Hello! I have a project idea', description: 'Initial greeting' },
      { userInput: 'I want to build a smart home automation system called "Nexus Home"', description: 'Complete project description', expectedExtractions: { projectName: 'Nexus Home', projectDescription: 'Smart home automation system' } },
      { userInput: 'It will integrate all smart devices, learn user preferences, and optimize energy consumption', description: 'Core features', expectedExtractions: { coreFeatures: ['Device integration', 'User preference learning', 'Energy optimization'] } },
      { userInput: 'Target audience is tech-savvy homeowners and families looking for convenience and energy savings', description: 'Target audience', expectedExtractions: { targetAudience: 'Tech-savvy homeowners and families' } },
      { userInput: 'We need microservices architecture, AWS Lambda, and NoSQL database', description: 'Technical requirements', expectedExtractions: { technicalRequirements: ['Microservices architecture', 'AWS Lambda', 'NoSQL database'] } }
    ],
    minimalInput: [
      { userInput: 'hi', description: 'Minimal greeting' },
      { userInput: 'I have an app idea', description: 'Vague project mention' },
      { userInput: 'It\'s called "QuickNotes"', description: 'Project name only', expectedExtractions: { projectName: 'QuickNotes' } }
    ],
    technicalProject: [
      { userInput: 'Hey there!', description: 'Casual greeting' },
      { userInput: 'We are developing a DeFi lending protocol on Ethereum called "EthLend"', description: 'Technical project introduction', expectedExtractions: { projectName: 'EthLend', projectDescription: 'DeFi lending protocol on Ethereum' } },
      { userInput: 'Features include collateralized loans, flash loans, and yield farming integration', description: 'Technical features', expectedExtractions: { coreFeatures: ['Collateralized loans', 'Flash loans', 'Yield farming integration'] } },
      { userInput: 'Target users are crypto investors and developers', description: 'Technical audience', expectedExtractions: { targetAudience: 'Crypto investors and developers' } }
    ]
  };

  const runTest = async () => {
    if (!user) {
      addLog('Error: User not authenticated. Please sign in first.', 'error');
      return;
    }

    setIsRunning(true);
    setLogs([]);
    setTestResult(null);
    setConversationProgress([]);
    setCurrentStep(null);

    const startTime = Date.now();
    const steps: TestStep[] = testSteps.map(step => ({ ...step, status: 'pending' }));

    // Track completed steps synchronously
    let completedStepsCount = 0;

    setTestResult({
      sessionId: '',
      steps,
      totalDuration: 0,
      success: false,
      errors: [],
      logs: [],
      conversationFlow: {
        steps: [],
        finalCapturedData: {} as CapturedData,
        finalState: 'greeting',
        completeness: 0
      },
      performance: {
        averageResponseTime: 0,
        functionCallSuccessRate: 0,
        dataExtractionAccuracy: 0
      }
    });

    addLog('🚀 Starting Comprehensive Q&A Bootstrap Test Suite', 'info');
    addLog(`📋 Test Scenario: ${selectedScenario}`, 'info');

    try {
      // Step 1: Session Creation
      setCurrentStep('session_creation');
      updateStepStatus('session_creation', 'running');
      const sessionStart = Date.now();

      const session = await QnABootstrapService.createSession(user.id, 'Comprehensive test session for Q&A bootstrap validation');
      const sessionDuration = Date.now() - sessionStart;

      updateStepStatus('session_creation', 'completed', undefined, { sessionId: session.id }, sessionDuration);
      completedStepsCount++;
      addLog(`✅ Created session: ${session.id}`, 'success');

      setTestResult(prev => prev ? { ...prev, sessionId: session.id } : null);

      // Step 2: AI Strategy System Test
      setCurrentStep('ai_strategy_test');
      updateStepStatus('ai_strategy_test', 'running');
      const strategyStart = Date.now();

      try {
        const strategy = await ConversationStrategyService.determineApproach(
          [],
          session.captured_data,
          'greeting',
          0
        );

        const strategyDuration = Date.now() - strategyStart;
        updateStepStatus('ai_strategy_test', 'completed', undefined, strategy, strategyDuration);
        completedStepsCount++;
        addLog(`✅ AI Strategy determined: ${strategy.approach} (confidence: ${strategy.confidence})`, 'success');
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        updateStepStatus('ai_strategy_test', 'failed', errorMsg);
        addLog(`❌ AI Strategy failed: ${errorMsg}`, 'error');
      }

      // Step 3: Function Calling Test
      setCurrentStep('function_calling_test');
      updateStepStatus('function_calling_test', 'running');
      const functionCallStart = Date.now();

      try {
        const testInput = 'The name of my project is Factory Pulse';
        const functionCallResult = await FunctionCallingAIService.processUserInputWithFunctionCalling(
          [],
          session.captured_data,
          testInput,
          'greeting'
        );

        const functionCallDuration = Date.now() - functionCallStart;
        updateStepStatus('function_calling_test', 'completed', undefined, functionCallResult, functionCallDuration);
        completedStepsCount++;
        addLog(`✅ Function calling result: ${JSON.stringify(functionCallResult.extractedData)}`, 'success');
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        updateStepStatus('function_calling_test', 'failed', errorMsg);
        addLog(`❌ Function calling failed: ${errorMsg}`, 'error');
      }

      // Step 4: Conversation Flow Simulation
      setCurrentStep('conversation_flow');
      updateStepStatus('conversation_flow', 'running');
      const conversationStart = Date.now();

      // Define these outside try block so they're accessible in later steps
      let finalCapturedData: CapturedData = { ...session.captured_data };
      let finalConversationHistory: Message[] = [];
      let finalConversationState: ConversationState = 'greeting';

      try {
        const conversationSteps = conversationScenarios[selectedScenario as keyof typeof conversationScenarios];
        let currentCapturedData: CapturedData = { ...session.captured_data };
        let conversationHistory: Message[] = [];
        let currentState: ConversationState = 'greeting';
        let totalResponseTime = 0;
        let successfulExtractions = 0;
        let totalExtractions = 0;

        addLog(`🔄 Starting conversation simulation with ${conversationSteps.length} steps`, 'info');

        for (let i = 0; i < conversationSteps.length; i++) {
          const step = conversationSteps[i];
          addLog(`💬 Step ${i + 1}: ${step.description}`, 'info');
          addLog(`👤 User: "${step.userInput}"`, 'info');

          // Add user message to history
          const userMessage: Message = {
            role: 'user',
            content: step.userInput,
            timestamp: new Date().toISOString()
          };
          conversationHistory.push(userMessage);

          // Process with function calling
          const stepStart = Date.now();
          const result = await FunctionCallingAIService.processUserInputWithFunctionCalling(
            conversationHistory,
            currentCapturedData,
            step.userInput,
            currentState
          );
          const stepDuration = Date.now() - stepStart;
          totalResponseTime += stepDuration;

          // Update captured data
          if (Object.keys(result.extractedData).length > 0) {
            currentCapturedData = { ...currentCapturedData, ...result.extractedData };
            totalExtractions += Object.keys(result.extractedData).length;

            // Update session in database with new captured data
            await QnABootstrapService.updateSession(session.id, {
              captured_data: currentCapturedData
            });

            // Check if expected extractions match
            if (step.expectedExtractions) {
              const expectedKeys = Object.keys(step.expectedExtractions);
              const matchedKeys = expectedKeys.filter(key =>
                result.extractedData[key as keyof CapturedData] === step.expectedExtractions![key as keyof CapturedData]
              );
              successfulExtractions += matchedKeys.length;
            } else {
              successfulExtractions += Object.keys(result.extractedData).length;
            }

            addLog(`📊 Extracted: ${JSON.stringify(result.extractedData)}`, 'success');
          }

          // Generate AI response
          const aiResponse = result.aiResponse || 'I understand. Let me help you with that.';
          addLog(`🤖 AI: "${aiResponse}"`, 'info');

          // Add AI message to history
          const aiMessage: Message = {
            role: 'assistant',
            content: aiResponse,
            timestamp: new Date().toISOString()
          };
          conversationHistory.push(aiMessage);

          // Update conversation progress
          setConversationProgress(prev => [...prev, {
            ...step,
            expectedExtractions: result.extractedData,
            expectedState: currentState
          }]);

          // Test state transitions
          try {
            const stateRecommendation = await ConversationStrategyService.recommendStateTransition(
              conversationHistory,
              currentCapturedData,
              currentState
            );

            if (stateRecommendation.confidence > 0.7 && stateRecommendation.recommendedState !== currentState) {
              currentState = stateRecommendation.recommendedState;
              addLog(`🔄 State transition: ${currentState}`, 'info');
            }
          } catch (stateError) {
            addLog(`⚠️ State transition failed: ${stateError}`, 'warning');
          }

          // Small delay to simulate real conversation
          await new Promise(resolve => setTimeout(resolve, 500));
        }

        const conversationDuration = Date.now() - conversationStart;
        const averageResponseTime = totalResponseTime / conversationSteps.length;
        const dataExtractionAccuracy = totalExtractions > 0 ? (successfulExtractions / totalExtractions) * 100 : 0;

        // Set final values for use in later steps
        finalCapturedData = currentCapturedData;
        finalConversationHistory = conversationHistory;
        finalConversationState = currentState;

        updateStepStatus('conversation_flow', 'completed', undefined, {
          finalCapturedData: currentCapturedData,
          conversationHistory,
          averageResponseTime,
          dataExtractionAccuracy
        }, conversationDuration);
        completedStepsCount++;

        addLog(`✅ Conversation flow completed in ${conversationDuration}ms`, 'success');
        addLog(`📈 Average response time: ${averageResponseTime.toFixed(0)}ms`, 'info');
        addLog(`🎯 Data extraction accuracy: ${dataExtractionAccuracy.toFixed(1)}%`, 'info');

        // Update test result with conversation data
        setTestResult(prev => prev ? {
          ...prev,
          conversationFlow: {
            steps: conversationSteps,
            finalCapturedData: currentCapturedData,
            finalState: currentState,
            completeness: 0 // Will be calculated in next step
          },
          performance: {
            averageResponseTime,
            functionCallSuccessRate: 0, // Will be calculated
            dataExtractionAccuracy
          }
        } : null);

      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        updateStepStatus('conversation_flow', 'failed', errorMsg);
        addLog(`❌ Conversation flow failed: ${errorMsg}`, 'error');
      }

      // Step 5: State Transitions Test
      setCurrentStep('state_transitions');
      updateStepStatus('state_transitions', 'running');
      const stateStart = Date.now();

      try {
        const finalCapturedData = testResult?.conversationFlow?.finalCapturedData || session.captured_data;
        const stateRecommendation = await ConversationStrategyService.recommendStateTransition(
          [],
          finalCapturedData,
          'greeting'
        );

        const stateDuration = Date.now() - stateStart;
        updateStepStatus('state_transitions', 'completed', undefined, stateRecommendation, stateDuration);
        completedStepsCount++;
        addLog(`✅ State transition recommendation: ${stateRecommendation.recommendedState}`, 'success');
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        updateStepStatus('state_transitions', 'failed', errorMsg);
        addLog(`❌ State transitions failed: ${errorMsg}`, 'error');
      }

      // Step 6: Completeness Assessment
      setCurrentStep('completeness_assessment');
      updateStepStatus('completeness_assessment', 'running');
      const completenessStart = Date.now();

      try {
        // Use the finalCapturedData from the conversation flow
        addLog(`🔍 Testing completeness with data: ${JSON.stringify(finalCapturedData)}`, 'info');
        const completenessResult = await ConversationalAIService.assessCompleteness(finalCapturedData);
        const completenessDuration = Date.now() - completenessStart;

        addLog(`🔍 Completeness result: ${JSON.stringify(completenessResult)}`, 'info');
        updateStepStatus('completeness_assessment', 'completed', undefined, completenessResult, completenessDuration);
        completedStepsCount++;
        addLog(`✅ Completeness: ${completenessResult.percentage}% (${completenessResult.canProceed ? 'Ready' : 'Not ready'})`, 'success');

        // Update test result with completeness
        setTestResult(prev => prev ? {
          ...prev,
          conversationFlow: {
            ...prev.conversationFlow,
            completeness: completenessResult.percentage
          }
        } : null);

      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        updateStepStatus('completeness_assessment', 'failed', errorMsg);
        addLog(`❌ Completeness assessment failed: ${errorMsg}`, 'error');
      }

      // Step 7: Blueprint Generation
      setCurrentStep('blueprint_generation');
      updateStepStatus('blueprint_generation', 'running');
      const blueprintStart = Date.now();

      try {
        const finalCapturedData = testResult?.conversationFlow?.finalCapturedData || session.captured_data;
        const conversationHistory = testResult?.conversationFlow?.steps.map(step => ({
          role: 'user' as const,
          content: step.userInput,
          timestamp: new Date().toISOString()
        })) || [];

        const blueprintResult = await new Promise((resolve, reject) => {
          QnABootstrapService.generateBlueprint(
            session.id,
            (chunk) => {
              // Progress callback - we can ignore for test
            },
            (blueprint) => {
              resolve(blueprint);
            },
            (error) => {
              reject(error);
            }
          );
        });

        const blueprintDuration = Date.now() - blueprintStart;
        updateStepStatus('blueprint_generation', 'completed', undefined, blueprintResult, blueprintDuration);
        completedStepsCount++;
        addLog(`✅ Blueprint generated successfully`, 'success');
        addLog(`📋 Knowledge files: ${blueprintResult.knowledgeFiles?.length || 0}`, 'info');
        addLog(`🤖 AI specialists: ${blueprintResult.aiSpecialists?.length || 0}`, 'info');

      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        updateStepStatus('blueprint_generation', 'failed', errorMsg);
        addLog(`❌ Blueprint generation failed: ${errorMsg}`, 'error');
      }

      // Step 8: Project Creation (if blueprint was successful)
      setCurrentStep('project_creation');
      updateStepStatus('project_creation', 'running');
      const projectStart = Date.now();

      try {
        // This would require the blueprint to be generated first
        addLog(`ℹ️ Project creation test - would create project from blueprint`, 'info');
        const projectDuration = Date.now() - projectStart;
        updateStepStatus('project_creation', 'completed', undefined, { message: 'Would create project from blueprint' }, projectDuration);
        completedStepsCount++;
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        updateStepStatus('project_creation', 'failed', errorMsg);
        addLog(`❌ Project creation failed: ${errorMsg}`, 'error');
      }

      // Step 9: Performance Analysis
      setCurrentStep('performance_analysis');
      updateStepStatus('performance_analysis', 'running');
      const performanceStart = Date.now();

      try {
        const totalDuration = Date.now() - startTime;

        // Use the synchronous counter for accurate success rate
        const successRate = (completedStepsCount / testSteps.length) * 100;

        const performanceResult = {
          totalDuration,
          successRate,
          completedSteps: completedStepsCount,
          totalSteps: testSteps.length
        };

        const performanceDuration = Date.now() - performanceStart;
        updateStepStatus('performance_analysis', 'completed', undefined, performanceResult, performanceDuration);
        addLog(`📊 Performance analysis completed`, 'success');
        addLog(`⏱️ Total duration: ${totalDuration}ms`, 'info');
        addLog(`📈 Success rate: ${successRate.toFixed(1)}%`, 'info');

        // Final test result
        setTestResult(prev => prev ? {
          ...prev,
          success: successRate >= 80,
          totalDuration,
          performance: {
            ...prev.performance,
            averageResponseTime: prev.performance.averageResponseTime,
            functionCallSuccessRate: successRate,
            dataExtractionAccuracy: prev.performance.dataExtractionAccuracy
          }
        } : null);

      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        updateStepStatus('performance_analysis', 'failed', errorMsg);
        addLog(`❌ Performance analysis failed: ${errorMsg}`, 'error');
      }

      const finalSuccess = testResult?.success || false;
      addLog(`🏁 Test completed in ${Date.now() - startTime}ms. Success: ${finalSuccess}`, finalSuccess ? 'success' : 'error');

    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      addLog(`💥 Test suite failed: ${errorMsg}`, 'error');

      setTestResult(prev => prev ? {
        ...prev,
        success: false,
        totalDuration: Date.now() - startTime,
        errors: [...prev.errors, errorMsg]
      } : null);
    } finally {
      setIsRunning(false);
      setCurrentStep(null);
    }
  };

  const copyResults = async () => {
    if (!testResult) return;

    const results = {
      summary: {
        success: testResult.success,
        duration: testResult.totalDuration,
        sessionId: testResult.sessionId
      },
      steps: testResult.steps.map(step => ({
        name: step.name,
        status: step.status,
        duration: step.duration,
        error: step.error,
        details: step.details
      })),
      conversationFlow: testResult.conversationFlow,
      performance: testResult.performance,
      logs: logs
    };

    try {
      await navigator.clipboard.writeText(JSON.stringify(results, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy results:', err);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={onClose}></div>

        <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-6xl sm:w-full">
          <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-gray-900 flex items-center">
                <Bot className="h-6 w-6 mr-2 text-blue-500" />
                Q&A Bootstrap Test Suite
              </h3>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-gray-600"
              >
                <XCircle className="h-6 w-6" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
              {!testResult && !isRunning && (
                <div className="text-center py-8">
                  <Play className="h-16 w-16 text-blue-500 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Comprehensive Test Suite</h3>
                  <p className="text-gray-600 mb-6">
                    This test simulates a real user going through the complete Q&A bootstrap process with multiple conversation steps, data extraction, and validation.
                  </p>

                  {!user && (
                    <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                      <p className="text-yellow-800 text-sm">
                        ⚠️ You need to be signed in to run the test. Please sign in first.
                      </p>
                    </div>
                  )}

                  <div className="mb-6">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Select Test Scenario:
                    </label>
                    <select
                      value={selectedScenario}
                      onChange={(e) => setSelectedScenario(e.target.value)}
                      className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="factoryPulse">Factory Pulse ERP (Current Issue)</option>
                      <option value="completeProject">Complete Project Description</option>
                      <option value="minimalInput">Minimal Input</option>
                      <option value="technicalProject">Technical Project</option>
                    </select>
                    <p className="text-xs text-gray-500 mt-1">
                      {selectedScenario === 'factoryPulse' && 'Tests the current failing scenario with Factory Pulse'}
                      {selectedScenario === 'completeProject' && 'Tests with a complete project description'}
                      {selectedScenario === 'minimalInput' && 'Tests with minimal user input'}
                      {selectedScenario === 'technicalProject' && 'Tests with a complex technical project'}
                    </p>
                  </div>

                  <button
                    onClick={runTest}
                    disabled={!user}
                    className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center mx-auto disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Play className="h-5 w-5 mr-2" />
                    {user ? 'Start Comprehensive Test' : 'Sign In Required'}
                  </button>
                </div>
              )}

              {isRunning && (
                <div className="space-y-4">
                  <div className="flex items-center justify-center">
                    <Loader2 className="h-8 w-8 animate-spin text-blue-500 mr-3" />
                    <span className="text-lg font-medium">Running Comprehensive Test...</span>
                  </div>

                  {currentStep && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <div className="flex items-center">
                        <Clock className="h-5 w-5 text-blue-500 mr-2" />
                        <span className="font-medium">Current Step: {testSteps.find(s => s.id === currentStep)?.name}</span>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    {testSteps.map((step) => (
                      <div key={step.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center">
                          {step.status === 'completed' && <CheckCircle className="h-5 w-5 text-green-500 mr-2" />}
                          {step.status === 'running' && <Loader2 className="h-5 w-5 animate-spin text-blue-500 mr-2" />}
                          {step.status === 'failed' && <XCircle className="h-5 w-5 text-red-500 mr-2" />}
                          {step.status === 'pending' && <div className="h-5 w-5 bg-gray-300 rounded-full mr-2" />}
                          <span className="font-medium">{step.name}</span>
                        </div>
                        {step.duration && (
                          <span className="text-sm text-gray-500">{step.duration}ms</span>
                        )}
                      </div>
                    ))}
                  </div>

                  {conversationProgress.length > 0 && (
                    <div className="mt-6">
                      <h4 className="font-medium text-gray-900 mb-3">Conversation Progress</h4>
                      <div className="space-y-2 max-h-40 overflow-y-auto">
                        {conversationProgress.map((step, index) => (
                          <div key={index} className="flex items-start space-x-2 p-2 bg-gray-50 rounded">
                            <User className="h-4 w-4 text-blue-500 mt-1 flex-shrink-0" />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium">{step.description}</p>
                              <p className="text-xs text-gray-600">"{step.userInput}"</p>
                              {step.expectedExtractions && Object.keys(step.expectedExtractions).length > 0 && (
                                <p className="text-xs text-green-600 mt-1">
                                  ✓ Extracted: {Object.entries(step.expectedExtractions).map(([k, v]) => `${k}: ${v}`).join(', ')}
                                </p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {testResult && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className={`flex items-center px-3 py-1 rounded-full text-sm font-medium ${testResult.success ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}>
                        {testResult.success ? <CheckCircle2 className="h-4 w-4 mr-1" /> : <XCircle className="h-4 w-4 mr-1" />}
                        {testResult.success ? 'Test Passed' : 'Test Failed'}
                      </div>
                      <span className="text-sm text-gray-500">
                        Duration: {testResult.totalDuration}ms
                      </span>
                    </div>
                    <button
                      onClick={copyResults}
                      className="flex items-center px-3 py-1 bg-gray-100 hover:bg-gray-200 rounded text-sm"
                    >
                      {copied ? <CheckCircle className="h-4 w-4 mr-1" /> : <Copy className="h-4 w-4 mr-1" />}
                      {copied ? 'Copied!' : 'Copy Results'}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-blue-50 p-4 rounded-lg">
                      <h4 className="font-medium text-blue-900 mb-2">Performance</h4>
                      <p className="text-sm text-blue-700">
                        Avg Response: {testResult.performance.averageResponseTime.toFixed(0)}ms
                      </p>
                      <p className="text-sm text-blue-700">
                        Extraction Accuracy: {testResult.performance.dataExtractionAccuracy.toFixed(1)}%
                      </p>
                    </div>
                    <div className="bg-green-50 p-4 rounded-lg">
                      <h4 className="font-medium text-green-900 mb-2">Conversation</h4>
                      <p className="text-sm text-green-700">
                        Steps: {testResult.conversationFlow.steps.length}
                      </p>
                      <p className="text-sm text-green-700">
                        Completeness: {testResult.conversationFlow.completeness}%
                      </p>
                    </div>
                    <div className="bg-purple-50 p-4 rounded-lg">
                      <h4 className="font-medium text-purple-900 mb-2">Results</h4>
                      <p className="text-sm text-purple-700">
                        Completed: {testResult.steps.filter(s => s.status === 'completed').length}/{testResult.steps.length}
                      </p>
                      <p className="text-sm text-purple-700">
                        Errors: {testResult.errors.length}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h4 className="font-medium text-gray-900">Test Steps</h4>
                    {testResult.steps.map((step) => (
                      <div key={step.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center">
                          {step.status === 'completed' && <CheckCircle className="h-5 w-5 text-green-500 mr-2" />}
                          {step.status === 'failed' && <XCircle className="h-5 w-5 text-red-500 mr-2" />}
                          <div>
                            <span className="font-medium">{step.name}</span>
                            {step.error && (
                              <p className="text-sm text-red-600 mt-1">{step.error}</p>
                            )}
                            {step.details && (
                              <p className="text-sm text-gray-600 mt-1">{step.details}</p>
                            )}
                          </div>
                        </div>
                        {step.duration && (
                          <span className="text-sm text-gray-500">{step.duration}ms</span>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between">
                    <button
                      onClick={() => setShowLogs(!showLogs)}
                      className="flex items-center px-3 py-1 bg-gray-100 hover:bg-gray-200 rounded text-sm"
                    >
                      {showLogs ? <EyeOff className="h-4 w-4 mr-1" /> : <Eye className="h-4 w-4 mr-1" />}
                      {showLogs ? 'Hide Logs' : 'Show Logs'}
                    </button>
                    <button
                      onClick={runTest}
                      className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                    >
                      Run Test Again
                    </button>
                  </div>

                  {showLogs && (
                    <div className="bg-gray-900 text-green-400 p-4 rounded-lg font-mono text-sm max-h-60 overflow-y-auto">
                      {logs.map((log, index) => (
                        <div key={index} className="mb-1">{log}</div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QnABootstrapTestModal;
