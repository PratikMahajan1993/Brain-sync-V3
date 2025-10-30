import { GoogleGenerativeAI } from '@google/generative-ai';
import { CapturedData, ConversationState, Message } from '../types/qna-bootstrap';

export interface ConversationStrategy {
  approach: 'conversational' | 'guided' | 'proactive';
  shouldAskDirectQuestion: boolean;
  suggestedQuestion?: string;
  contextualHints: string[];
  reasoning: string;
  nextState?: ConversationState;
  confidence: number;
}

export interface StateTransitionRecommendation {
  currentState: ConversationState;
  recommendedState: ConversationState;
  reasoning: string;
  confidence: number;
  requiredActions?: string[];
}

export class AIConversationStrategyService {
  private static genAI = new GoogleGenerativeAI(import.meta.env.VITE_GEMINI_API_KEY);

  /**
   * Use AI to determine the best conversation approach based on current context
   */
  static async determineConversationStrategy(
    conversationHistory: Message[],
    capturedData: CapturedData,
    currentState: ConversationState,
    messageCount: number
  ): Promise<ConversationStrategy> {
    // Validate inputs
    if (!Array.isArray(conversationHistory)) {
      console.warn('AIConversationStrategyService: conversationHistory is not an array, using fallback');
      return this.getFallbackStrategy(capturedData, messageCount);
    }

    if (!capturedData || typeof capturedData !== 'object') {
      console.warn('AIConversationStrategyService: capturedData is invalid, using fallback');
      return this.getFallbackStrategy({} as CapturedData, messageCount);
    }

    const model = this.genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
      generationConfig: {
        temperature: 0.7,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 1024,
      }
    });

    const prompt = this.buildStrategyPrompt(conversationHistory, capturedData, currentState, messageCount);

    try {
      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      return this.parseStrategyResponse(text);
    } catch (error) {
      console.error('AIConversationStrategyService: Error determining strategy:', error);
      return this.getFallbackStrategy(capturedData, messageCount);
    }
  }

  /**
   * Use AI to generate the next question based on current context
   */
  static async generateNextQuestion(
    conversationHistory: Message[],
    capturedData: CapturedData,
    currentState: ConversationState,
    missingFields: string[]
  ): Promise<string> {
    // Validate inputs
    if (!Array.isArray(conversationHistory)) {
      console.warn('AIConversationStrategyService: conversationHistory is not an array, using fallback question');
      return this.getFallbackQuestion(missingFields || []);
    }

    if (!Array.isArray(missingFields)) {
      console.warn('AIConversationStrategyService: missingFields is not an array, using fallback question');
      return this.getFallbackQuestion([]);
    }

    const model = this.genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
      generationConfig: {
        temperature: 0.8,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 512,
      }
    });

    const prompt = this.buildQuestionPrompt(conversationHistory, capturedData, currentState, missingFields);

    try {
      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      return this.parseQuestionResponse(text);
    } catch (error) {
      console.error('AIConversationStrategyService: Error generating question:', error);
      return this.getFallbackQuestion(missingFields);
    }
  }

  /**
   * Use AI to recommend state transitions based on progress
   */
  static async recommendStateTransition(
    conversationHistory: Message[],
    capturedData: CapturedData,
    currentState: ConversationState
  ): Promise<StateTransitionRecommendation> {
    const model = this.genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
      generationConfig: {
        temperature: 0.6,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 512,
      }
    });

    const prompt = this.buildStateTransitionPrompt(conversationHistory, capturedData, currentState);

    try {
      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      return this.parseStateTransitionResponse(text, currentState);
    } catch (error) {
      console.error('AIConversationStrategyService: Error recommending state transition:', error);
      return this.getFallbackStateTransition(currentState);
    }
  }

  /**
   * Use AI to assess conversation quality and suggest improvements
   */
  static async assessConversationQuality(
    conversationHistory: Message[],
    capturedData: CapturedData
  ): Promise<{
    quality: 'excellent' | 'good' | 'needs_improvement' | 'poor';
    issues: string[];
    suggestions: string[];
    engagement: number; // 0-100
  }> {
    const model = this.genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
      generationConfig: {
        temperature: 0.5,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 1024,
      }
    });

    const prompt = this.buildQualityAssessmentPrompt(conversationHistory, capturedData);

    try {
      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      return this.parseQualityAssessmentResponse(text);
    } catch (error) {
      console.error('AIConversationStrategyService: Error assessing conversation quality:', error);
      return {
        quality: 'needs_improvement',
        issues: ['Unable to assess conversation quality'],
        suggestions: ['Continue gathering project information'],
        engagement: 50
      };
    }
  }

  private static buildStrategyPrompt(
    conversationHistory: Message[],
    capturedData: CapturedData,
    currentState: ConversationState,
    messageCount: number
  ): string {
    // Ensure conversationHistory is an array and has content
    const safeConversationHistory = Array.isArray(conversationHistory) ? conversationHistory : [];
    const conversationText = safeConversationHistory
      .map(msg => `${msg.role}: ${msg.content}`)
      .join('\n');

    const capturedFields = Object.entries(capturedData)
      .filter(([_, value]) => value && (Array.isArray(value) ? value.length > 0 : value.toString().trim().length > 0))
      .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : value}`)
      .join('\n');

    return `You are an expert conversation strategist for a project consultation AI. Analyze the current conversation and recommend the best approach.

CONVERSATION CONTEXT:
${conversationText}

CURRENT STATE: ${currentState}
MESSAGE COUNT: ${messageCount}

CAPTURED DATA:
${capturedFields || 'No data captured yet'}

AVAILABLE APPROACHES:
1. CONVERSATIONAL: Open-ended, natural flow, let user share freely
2. GUIDED: Gentle steering toward missing information
3. PROACTIVE: Direct questions for specific missing data

CONSIDERATIONS:
- User engagement level (are they responding well?)
- Information completeness (what's still missing?)
- Conversation flow (is it natural or stuck?)
- User's communication style (detailed vs brief)
- Urgency (how long has this been going?)

RESPOND WITH JSON ONLY:
{
  "approach": "conversational|guided|proactive",
  "shouldAskDirectQuestion": true/false,
  "suggestedQuestion": "specific question to ask next",
  "contextualHints": ["hint1", "hint2"],
  "reasoning": "explanation of why this approach",
  "nextState": "suggested next conversation state",
  "confidence": 0.0-1.0
}`;
  }

  private static buildQuestionPrompt(
    conversationHistory: Message[],
    capturedData: CapturedData,
    currentState: ConversationState,
    missingFields: string[]
  ): string {
    // Ensure conversationHistory is an array and has content
    const safeConversationHistory = Array.isArray(conversationHistory) ? conversationHistory : [];
    const conversationText = safeConversationHistory
      .slice(-3) // Last 3 messages for context
      .map(msg => `${msg.role}: ${msg.content}`)
      .join('\n');

    const capturedFields = Object.entries(capturedData)
      .filter(([_, value]) => value && (Array.isArray(value) ? value.length > 0 : value.toString().trim().length > 0))
      .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : value}`)
      .join('\n');

    return `You are an expert at asking engaging, natural questions to gather project information.

CONVERSATION CONTEXT (last 3 messages):
${conversationText}

CURRENT STATE: ${currentState}
MISSING FIELDS: ${missingFields.join(', ')}

CAPTURED DATA:
${capturedFields || 'No data captured yet'}

GUIDELINES:
- Ask ONE specific, engaging question
- Make it feel natural and conversational
- Reference what they've already shared
- Don't be repetitive or robotic
- Focus on the most important missing information
- Be encouraging and curious

EXAMPLES:
- "That sounds fascinating! What specific problem does Factory Pulse solve for SMEs?"
- "I love the multi-agent approach! What would be the main responsibilities of each agent?"
- "Great name! Can you tell me more about the 'ergonomic' aspect - what makes it user-friendly?"

RESPOND WITH ONLY THE QUESTION TEXT (no JSON, no quotes, just the question):`;
  }

  private static buildStateTransitionPrompt(
    conversationHistory: Message[],
    capturedData: CapturedData,
    currentState: ConversationState
  ): string {
    // Ensure conversationHistory is an array and has content
    const safeConversationHistory = Array.isArray(conversationHistory) ? conversationHistory : [];
    const conversationText = safeConversationHistory
      .map(msg => `${msg.role}: ${msg.content}`)
      .join('\n');

    const capturedFields = Object.entries(capturedData)
      .filter(([_, value]) => value && (Array.isArray(value) ? value.length > 0 : value.toString().trim().length > 0))
      .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : value}`)
      .join('\n');

    return `You are analyzing a project consultation conversation to recommend the next conversation state.

CONVERSATION:
${conversationText}

CURRENT STATE: ${currentState}

CAPTURED DATA:
${capturedFields || 'No data captured yet'}

AVAILABLE STATES:
- greeting: Initial welcome
- exploring_idea: Understanding the project concept
- gathering_basics: Getting name, mission, description
- defining_features: Collecting core features
- identifying_audience: Understanding target users
- technical_discussion: Optional technical requirements
- suggesting_structure: AI suggests knowledge files & specialists
- confirming_completeness: Final check before blueprint
- ready_for_blueprint: All data collected

ANALYSIS CRITERIA:
- What information do we have?
- What's still missing?
- Is the user engaged and responsive?
- Are we ready to move to the next phase?
- What would be the most logical next step?

RESPOND WITH JSON ONLY:
{
  "currentState": "${currentState}",
  "recommendedState": "next_state",
  "reasoning": "why this transition makes sense",
  "confidence": 0.0-1.0,
  "requiredActions": ["action1", "action2"]
}`;
  }

  private static buildQualityAssessmentPrompt(
    conversationHistory: Message[],
    capturedData: CapturedData
  ): string {
    // Ensure conversationHistory is an array and has content
    const safeConversationHistory = Array.isArray(conversationHistory) ? conversationHistory : [];
    const conversationText = safeConversationHistory
      .map(msg => `${msg.role}: ${msg.content}`)
      .join('\n');

    const capturedFields = Object.entries(capturedData)
      .filter(([_, value]) => value && (Array.isArray(value) ? value.length > 0 : value.toString().trim().length > 0))
      .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : value}`)
      .join('\n');

    return `You are assessing the quality of a project consultation conversation.

CONVERSATION:
${conversationText}

CAPTURED DATA:
${capturedFields || 'No data captured yet'}

ASSESSMENT CRITERIA:
- User engagement (are they participating actively?)
- Information quality (detailed vs vague responses)
- Conversation flow (natural vs forced)
- Progress made (how much information gathered?)
- Clarity of communication
- Responsiveness to questions

QUALITY LEVELS:
- excellent: Highly engaged, detailed responses, natural flow
- good: Good engagement, adequate responses, smooth flow
- needs_improvement: Some engagement issues or unclear responses
- poor: Low engagement, vague responses, forced conversation

RESPOND WITH JSON ONLY:
{
  "quality": "excellent|good|needs_improvement|poor",
  "issues": ["issue1", "issue2"],
  "suggestions": ["suggestion1", "suggestion2"],
  "engagement": 0-100
}`;
  }

  private static parseStrategyResponse(text: string): ConversationStrategy {
    try {
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return {
          approach: parsed.approach || 'conversational',
          shouldAskDirectQuestion: parsed.shouldAskDirectQuestion || false,
          suggestedQuestion: parsed.suggestedQuestion,
          contextualHints: parsed.contextualHints || [],
          reasoning: parsed.reasoning || 'AI-generated strategy',
          nextState: parsed.nextState,
          confidence: parsed.confidence || 0.7
        };
      }
    } catch (error) {
      console.error('AIConversationStrategyService: Error parsing strategy response:', error);
    }

    return this.getFallbackStrategy({} as CapturedData, 0);
  }

  private static parseQuestionResponse(text: string): string {
    // Clean up the response - remove any JSON formatting or extra text
    const cleaned = text.trim().replace(/^["']|["']$/g, '');
    return cleaned || "What would you like to tell me about your project?";
  }

  private static parseStateTransitionResponse(text: string, currentState: ConversationState): StateTransitionRecommendation {
    try {
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return {
          currentState,
          recommendedState: parsed.recommendedState || currentState,
          reasoning: parsed.reasoning || 'AI-recommended transition',
          confidence: parsed.confidence || 0.7,
          requiredActions: parsed.requiredActions || []
        };
      }
    } catch (error) {
      console.error('AIConversationStrategyService: Error parsing state transition response:', error);
    }

    return this.getFallbackStateTransition(currentState);
  }

  private static parseQualityAssessmentResponse(text: string): {
    quality: 'excellent' | 'good' | 'needs_improvement' | 'poor';
    issues: string[];
    suggestions: string[];
    engagement: number;
  } {
    try {
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return {
          quality: parsed.quality || 'needs_improvement',
          issues: parsed.issues || [],
          suggestions: parsed.suggestions || [],
          engagement: parsed.engagement || 50
        };
      }
    } catch (error) {
      console.error('AIConversationStrategyService: Error parsing quality assessment response:', error);
    }

    return {
      quality: 'needs_improvement',
      issues: ['Unable to assess conversation quality'],
      suggestions: ['Continue gathering project information'],
      engagement: 50
    };
  }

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

  private static getFallbackStateTransition(currentState: ConversationState): StateTransitionRecommendation {
    return {
      currentState,
      recommendedState: currentState,
      reasoning: 'Fallback: No transition recommended',
      confidence: 0.5,
      requiredActions: []
    };
  }
}
