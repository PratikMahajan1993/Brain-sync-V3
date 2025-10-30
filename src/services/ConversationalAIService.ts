import { CapturedData, ConversationState, ConversationStrategy, Message } from '../types/qna-bootstrap';
import { ConversationStrategyService } from './ConversationStrategyService';
import { FunctionCallingAIService } from './FunctionCallingAIService';
import { StreamingAIService } from './StreamingAIService';

export class ConversationalAIService {
  /**
   * Assess if we have enough information to generate a project blueprint
   */
  static async assessCompleteness(
    capturedData: CapturedData
  ): Promise<{
    percentage: number;
    missingFields: string[];
    canProceed: boolean;
    nextSuggestedQuestion?: string;
    priority: 'high' | 'medium' | 'low';
  }> {
    console.log('ConversationalAIService: Assessing completeness for data:', capturedData);

    const fieldWeights = {
      projectName: { weight: 20, minLength: 3, label: 'Project name' },
      projectDescription: { weight: 25, minLength: 20, label: 'Project description' },
      coreFeatures: { weight: 20, minItems: 2, label: 'Core features' },
      targetAudience: { weight: 15, minLength: 10, label: 'Target audience' },
      technicalRequirements: { weight: 10, minItems: 1, label: 'Technical requirements' },
      timeline: { weight: 5, minLength: 3, label: 'Timeline' },
      budget: { weight: 3, minLength: 3, label: 'Budget' },
      successMetrics: { weight: 2, minItems: 1, label: 'Success metrics' }
    };

    const missingFields: string[] = [];
    let totalWeight = 0;
    let completedWeight = 0;

    // Check each field
    Object.entries(fieldWeights).forEach(([field, config]) => {
      totalWeight += config.weight;

      let hasValue = false;
      if (field === 'coreFeatures' || field === 'technicalRequirements' || field === 'successMetrics') {
        hasValue = Array.isArray(capturedData[field as keyof CapturedData]) &&
                   (capturedData[field as keyof CapturedData] as string[]).length >= config.minItems;
      } else {
        const value = capturedData[field as keyof CapturedData] as string;
        hasValue = !!value && value.trim().length >= config.minLength;
      }

      console.log(`Field ${field}: hasValue=${hasValue}, value=`, capturedData[field as keyof CapturedData]);

      if (hasValue) {
        completedWeight += config.weight;
      } else {
        missingFields.push(`${config.label} (${field === 'coreFeatures' || field === 'technicalRequirements' || field === 'successMetrics'
          ? `at least ${config.minItems} item${config.minItems > 1 ? 's' : ''}`
          : `at least ${config.minLength} characters`})`);
      }
    });

    const percentage = Math.round((completedWeight / totalWeight) * 100);

    console.log(`Completeness calculation: completedWeight=${completedWeight}, totalWeight=${totalWeight}, percentage=${percentage}`);

    // Can proceed if we have the essential fields for blueprint generation
    const essentialFields = ['projectName', 'projectDescription', 'coreFeatures', 'targetAudience'];
    const hasEssentialFields = essentialFields.every(field => {
      if (field === 'coreFeatures') {
        return Array.isArray(capturedData[field as keyof CapturedData]) &&
               (capturedData[field as keyof CapturedData] as string[]).length >= 2;
      } else {
        const value = capturedData[field as keyof CapturedData] as string;
        return !!value && value.trim().length >= (field === 'projectName' ? 3 : 10);
      }
    });

    const canProceed = hasEssentialFields && percentage >= 80;

    // Determine priority based on missing essential fields
    const missingEssentialFields = essentialFields.filter(field => {
      if (field === 'coreFeatures') {
        return !Array.isArray(capturedData[field as keyof CapturedData]) ||
               (capturedData[field as keyof CapturedData] as string[]).length < 2;
      } else {
        const value = capturedData[field as keyof CapturedData] as string;
        return !value || value.trim().length < (field === 'projectName' ? 3 : 10);
      }
    });

    let priority: 'high' | 'medium' | 'low';
    if (missingEssentialFields.length > 2) {
      priority = 'high';
    } else if (missingEssentialFields.length > 0) {
      priority = 'medium';
    } else {
      priority = 'low';
    }

    // Generate next suggested question
    let nextSuggestedQuestion: string | undefined;
    if (missingFields.length > 0) {
      const nextField = missingEssentialFields[0] || Object.keys(fieldWeights).find(field =>
        missingFields.some(mf => mf.includes(fieldWeights[field as keyof typeof fieldWeights].label))
      );

      if (nextField) {
        const fieldConfig = fieldWeights[nextField as keyof typeof fieldWeights];
        if (nextField === 'projectName') {
          nextSuggestedQuestion = 'What would you like to call your project?';
        } else if (nextField === 'projectDescription') {
          nextSuggestedQuestion = 'Can you tell me more about what your project does?';
        } else if (nextField === 'coreFeatures') {
          nextSuggestedQuestion = 'What are the main features you want to include?';
        } else if (nextField === 'targetAudience') {
          nextSuggestedQuestion = 'Who do you see using this project?';
        } else {
          nextSuggestedQuestion = `Tell me about your ${fieldConfig.label.toLowerCase()}.`;
        }
      }
    }

    return {
      percentage,
      missingFields,
      canProceed,
      nextSuggestedQuestion,
      priority
    };
  }

  /**
   * Process user input with function calling for intelligent data extraction
   */
  static async processUserInputWithFunctionCalling(
    conversationHistory: Message[],
    capturedData: CapturedData,
    userInput: string,
    conversationState: 'general_chat' | 'information_gathering' | 'ready_to_proceed'
  ): Promise<{
    extractedData: Partial<CapturedData>;
    aiResponse: string;
    feasibilityAssessment?: any;
    nextQuestion?: string;
  }> {
    return await FunctionCallingAIService.processUserInput(
      conversationHistory,
      capturedData,
      userInput,
      conversationState
    );
  }

  /**
   * Generate AI response based on conversation state and context
   */
  static async generateResponse(
    conversationHistory: Message[],
    capturedData: CapturedData,
    conversationState: ConversationState,
    onChunk: (text: string) => void,
    onComplete: (response: string) => void,
    onError: (error: Error) => void
  ): Promise<void> {
    console.log('ConversationalAIService.generateResponse called with:', {
      conversationHistoryLength: conversationHistory.length,
      capturedData: capturedData,
      capturedDataType: typeof capturedData,
      conversationState
    });

    // Determine conversation strategy
    const messageCount = conversationHistory.filter(m => m.role === 'user').length;
    const strategy = ConversationStrategyService.determineApproach(
      conversationState,
      capturedData,
      messageCount
    );

    const prompt = this.buildResponsePrompt(conversationHistory, capturedData, conversationState, strategy);

    await StreamingAIService.streamText(
      prompt,
      onChunk,
      onComplete,
      onError,
      6000 // Max tokens for responses
    );
  }

  /**
   * Build a prompt based on conversation state and strategy
   */
  private static buildResponsePrompt(
    conversationHistory: Message[],
    capturedData: CapturedData,
    conversationState: ConversationState,
    strategy: ConversationStrategy
  ): string {
    console.log('buildResponsePrompt called with:', {
      conversationHistoryLength: conversationHistory.length,
      capturedData: capturedData,
      capturedDataType: typeof capturedData,
      conversationState,
      strategy: strategy.approach
    });

    const conversationText = conversationHistory
      .map(msg => `${msg.role}: ${msg.content}`)
      .join('\n');

    const capturedDataText = JSON.stringify(capturedData, null, 2);

    // Get contextual hints for the current state
    const contextualHints = ConversationStrategyService.getContextualHints(conversationState, capturedData);

    // Build base prompt with strategy context
    let basePrompt = `You are a friendly AI assistant helping users create detailed project blueprints through conversation.

Current conversation:
${conversationText}

Captured data so far:
${capturedDataText}

Conversation state: ${conversationState}
Strategy: ${strategy.approach}

Contextual hints:
${contextualHints.map(hint => `- ${hint}`).join('\n')}`;

    // Add strategy-specific instructions
    if (strategy.approach === 'conversational') {
      basePrompt += `

You should:
1. Be warm, encouraging, and conversational
2. Ask open-ended questions to understand their vision
3. Show genuine interest in their project ideas
4. Let the conversation flow naturally
5. Build rapport and trust

Guidelines:
- Don't be too direct or pushy
- Ask follow-up questions that show you're listening
- Acknowledge what they've shared
- Be supportive and encouraging`;
    } else if (strategy.approach === 'guided') {
      basePrompt += `

You should:
1. Gently guide the conversation towards missing information
2. Reference what they've already shared to build context
3. Ask specific but natural questions
4. Help them think through their project details
5. Show progress by acknowledging what you've learned

Guidelines:
- Connect new questions to what they've already told you
- Make questions feel natural and conversational
- If they gave good information, acknowledge it first
- Focus on one topic at a time
- Be encouraging while being helpful`;

      if (strategy.suggestedQuestion) {
        basePrompt += `\n\nSuggested next question: "${strategy.suggestedQuestion}"`;
      }
    } else if (strategy.approach === 'proactive') {
      basePrompt += `

You should:
1. Be direct about what information is still needed
2. Focus on the most critical missing fields
3. Help them complete their project blueprint efficiently
4. Be clear about what's needed without being pushy
5. Offer to help them think through difficult questions

Guidelines:
- Be clear and specific about what's missing
- Explain why certain information is important
- Offer to help them think through their answers
- Be encouraging while being direct
- Focus on the essential fields first`;

      if (strategy.suggestedQuestion) {
        basePrompt += `\n\nSuggested next question: "${strategy.suggestedQuestion}"`;
      }
    }

    // Add state-specific instructions
    switch (conversationState) {
      case 'greeting':
        basePrompt += `\n\nThis is the initial greeting. Welcome them warmly and ask about their project idea in an open-ended way.`;
        break;
      case 'exploring_idea':
        basePrompt += `\n\nHelp them explore and refine their project concept. Ask clarifying questions about their vision.`;
        break;
      case 'gathering_basics':
        basePrompt += `\n\nFocus on getting the project name and core description. Help them articulate their project's purpose clearly.`;
        break;
      case 'defining_features':
        basePrompt += `\n\nHelp them identify key features and capabilities. Ask about specific functionalities they want.`;
        break;
      case 'identifying_audience':
        basePrompt += `\n\nHelp them define their target users. Ask about user needs and pain points.`;
        break;
      case 'technical_discussion':
        basePrompt += `\n\nDiscuss technical requirements and constraints. Ask about preferred technologies or platforms.`;
        break;
      case 'suggesting_structure':
        basePrompt += `\n\nSuggest knowledge files and AI specialists. Help them think about project organization.`;
        break;
      case 'confirming_completeness':
        basePrompt += `\n\nReview what information has been gathered. Ask for any final details or clarifications.`;
        break;
      case 'ready_for_blueprint':
        basePrompt += `\n\nConfirm they're ready to create the blueprint. Explain what the blueprint will include.`;
        break;
    }

    basePrompt += `\n\nRespond naturally and helpfully to the user's message.`;

    return basePrompt;
  }
}
