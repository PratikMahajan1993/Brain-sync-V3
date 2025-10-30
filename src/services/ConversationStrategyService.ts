import { CapturedData, ConversationState, Message } from '../types/qna-bootstrap';
import { AIConversationStrategyService, ConversationStrategy } from './AIConversationStrategyService';

export class ConversationStrategyService {
  /**
   * Use AI to determine the best conversation approach
   */
  static async determineApproach(
    conversationHistory: Message[],
    capturedData: CapturedData,
    conversationState: ConversationState,
    messageCount: number
  ): Promise<ConversationStrategy> {
    try {
      return await AIConversationStrategyService.determineConversationStrategy(
        conversationHistory,
        capturedData,
        conversationState,
        messageCount
      );
    } catch (error) {
      console.error('ConversationStrategyService: Error getting AI strategy, using fallback:', error);
      return this.getFallbackStrategy(capturedData, messageCount);
    }
  }

  /**
   * Use AI to generate the next question
   */
  static async generateNextQuestion(
    conversationHistory: Message[],
    capturedData: CapturedData,
    conversationState: ConversationState,
    missingFields: string[]
  ): Promise<string> {
    try {
      return await AIConversationStrategyService.generateNextQuestion(
        conversationHistory,
        capturedData,
        conversationState,
        missingFields
      );
    } catch (error) {
      console.error('ConversationStrategyService: Error generating AI question, using fallback:', error);
      return this.getFallbackQuestion(missingFields);
    }
  }

  /**
   * Use AI to recommend state transitions
   */
  static async recommendStateTransition(
    conversationHistory: Message[],
    capturedData: CapturedData,
    currentState: ConversationState
  ) {
    try {
      return await AIConversationStrategyService.recommendStateTransition(
        conversationHistory,
        capturedData,
        currentState
      );
    } catch (error) {
      console.error('ConversationStrategyService: Error getting AI state transition, using fallback:', error);
      return this.getFallbackStateTransition(currentState);
    }
  }

  /**
   * Assess conversation quality using AI
   */
  static async assessConversationQuality(
    conversationHistory: Message[],
    capturedData: CapturedData
  ) {
    try {
      return await AIConversationStrategyService.assessConversationQuality(
        conversationHistory,
        capturedData
      );
    } catch (error) {
      console.error('ConversationStrategyService: Error assessing conversation quality:', error);
      return {
        quality: 'needs_improvement' as const,
        issues: ['Unable to assess conversation quality'],
        suggestions: ['Continue gathering project information'],
        engagement: 50
      };
    }
  }

  /**
   * Fallback strategy when AI is unavailable
   */
  private static getFallbackStrategy(capturedData: CapturedData, messageCount: number): ConversationStrategy {
    const hasData = Object.values(capturedData).some(value =>
      value && (Array.isArray(value) ? value.length > 0 : value.toString().trim().length > 0)
    );

    if (messageCount < 3) {
      return {
        approach: 'conversational',
        shouldAskDirectQuestion: false,
        contextualHints: ['Early conversation - let user share naturally'],
        reasoning: 'Fallback: Early conversation stage',
        confidence: 0.5
      };
    } else if (hasData) {
      return {
        approach: 'guided',
        shouldAskDirectQuestion: true,
        suggestedQuestion: 'What else can you tell me about your project?',
        contextualHints: ['Some data captured - guide toward completion'],
        reasoning: 'Fallback: Some progress made',
        confidence: 0.6
      };
    } else {
      return {
        approach: 'proactive',
        shouldAskDirectQuestion: true,
        suggestedQuestion: 'What kind of project are you working on?',
        contextualHints: ['No data captured - be more direct'],
        reasoning: 'Fallback: No progress - be proactive',
        confidence: 0.7
      };
    }
  }

  /**
   * Fallback question generation
   */
  private static getFallbackQuestion(missingFields: string[]): string {
    if (missingFields.includes('Project name')) {
      return 'What would you like to name your project?';
    } else if (missingFields.includes('Project description')) {
      return 'Can you describe your project in more detail? What problem does it solve?';
    } else if (missingFields.includes('Core features')) {
      return 'What are the main features or functionalities you envision for this project?';
    } else if (missingFields.includes('Target audience')) {
      return 'Who is the primary target audience or user base for your project?';
    }
    return 'What else can you tell me about your project?';
  }

  /**
   * Fallback state transition
   */
  private static getFallbackStateTransition(currentState: ConversationState) {
    // Simple fallback logic based on current state
    let recommendedState = currentState;
    let reasoning = 'Fallback: No transition recommended';
    let confidence = 0.5;

    // Basic state progression logic
    if (currentState === 'greeting') {
      recommendedState = 'gathering_basics';
      reasoning = 'Fallback: Move to gathering basics after greeting';
      confidence = 0.7;
    } else if (currentState === 'gathering_basics') {
      recommendedState = 'defining_features';
      reasoning = 'Fallback: Move to defining features after gathering basics';
      confidence = 0.7;
    } else if (currentState === 'defining_features') {
      recommendedState = 'identifying_audience';
      reasoning = 'Fallback: Move to identifying audience after defining features';
      confidence = 0.7;
    } else if (currentState === 'identifying_audience') {
      recommendedState = 'ready_for_blueprint';
      reasoning = 'Fallback: Move to ready for blueprint after identifying audience';
      confidence = 0.7;
    }

    return {
      currentState,
      recommendedState,
      reasoning,
      confidence,
      requiredActions: []
    };
  }

  /**
   * Get contextual hints for debugging/logging
   */
  static getContextualHints(conversationState: ConversationState, capturedData: CapturedData): string[] {
    const hints: string[] = [];
    if (capturedData.projectName) hints.push(`Project Name: ${capturedData.projectName}`);
    if (capturedData.projectDescription) hints.push(`Project Mission: ${capturedData.projectDescription}`);
    if (capturedData.coreFeatures.length > 0) hints.push(`Core Features: ${capturedData.coreFeatures.join(', ')}`);
    if (capturedData.targetAudience) hints.push(`Target Audience: ${capturedData.targetAudience}`);
    return hints;
  }

  /**
   * Check if conversation is stuck and needs intervention
   */
  static isConversationStuck(
    conversationHistory: Message[],
    capturedData: CapturedData,
    lastActivityTime: Date
  ): boolean {
    const now = new Date();
    const timeSinceLastActivity = now.getTime() - lastActivityTime.getTime();
    const minutesSinceLastActivity = timeSinceLastActivity / (1000 * 60);

    // If no activity for 5+ minutes, consider stuck
    if (minutesSinceLastActivity > 5) {
      return true;
    }

    // If many messages but low completeness, might be stuck
    const userMessages = conversationHistory.filter(m => m.role === 'user');
    const completeness = this.calculateCompleteness(capturedData);

    if (userMessages.length > 10 && completeness < 30) {
      return true;
    }

    return false;
  }

  /**
   * Calculate completeness percentage based on captured data
   */
  private static calculateCompleteness(capturedData: CapturedData): number {
    const fields = {
      projectName: { weight: 20, hasValue: !!capturedData.projectName && capturedData.projectName.trim().length >= 3 },
      projectDescription: { weight: 25, hasValue: !!capturedData.projectDescription && capturedData.projectDescription.trim().length >= 20 },
      coreFeatures: { weight: 20, hasValue: capturedData.coreFeatures.length >= 2 },
      targetAudience: { weight: 15, hasValue: !!capturedData.targetAudience && capturedData.targetAudience.trim().length >= 10 },
      technicalRequirements: { weight: 10, hasValue: capturedData.technicalRequirements.length >= 1 },
      timeline: { weight: 5, hasValue: !!capturedData.timeline && capturedData.timeline.trim().length >= 3 },
      budget: { weight: 3, hasValue: !!capturedData.budget && capturedData.budget.trim().length >= 3 },
      successMetrics: { weight: 2, hasValue: capturedData.successMetrics.length >= 1 }
    };

    let totalWeight = 0;
    let completedWeight = 0;

    Object.values(fields).forEach(field => {
      totalWeight += field.weight;
      if (field.hasValue) {
        completedWeight += field.weight;
      }
    });

    return Math.round((completedWeight / totalWeight) * 100);
  }
}
