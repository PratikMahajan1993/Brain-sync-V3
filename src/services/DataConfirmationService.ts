import { CapturedData } from '../types/qna-bootstrap';

export class DataConfirmationService {
  /**
   * Generate confirmation message for captured data
   */
  static generateConfirmationMessage(
    field: keyof CapturedData,
    value: any,
    confidence: number
  ): string {
    const fieldLabels: Record<keyof CapturedData, string> = {
      projectName: 'project name',
      projectDescription: 'project description',
      coreFeatures: 'core features',
      targetAudience: 'target audience',
      technicalRequirements: 'technical requirements',
      timeline: 'timeline',
      budget: 'budget',
      successMetrics: 'success metrics'
    };

    const fieldLabel = fieldLabels[field];
    let message = '';

    if (Array.isArray(value)) {
      if (value.length === 0) {
        message = `I didn't capture any ${fieldLabel}. Did you mention any?`;
      } else if (value.length === 1) {
        message = `I captured "${value[0]}" as your ${fieldLabel}. Is that correct?`;
      } else {
        const items = value.slice(0, 2).join('", "');
        const more = value.length > 2 ? ` and ${value.length - 2} more` : '';
        message = `I captured these ${fieldLabel}: "${items}"${more}. Is that correct?`;
      }
    } else {
      message = `I captured "${value}" as your ${fieldLabel}. Is that correct?`;
    }

    // Add confidence indicator for low confidence
    if (confidence < 0.8) {
      message += ` (I'm ${Math.round(confidence * 100)}% confident about this)`;
    }

    return message;
  }

  /**
   * Check if confirmation is needed based on confidence and field importance
   */
  static shouldConfirm(
    field: keyof CapturedData,
    confidence: number,
    currentValue: any
  ): boolean {
    // High-priority fields (name, mission, description) always confirm if confidence < 0.9
    const highPriorityFields: (keyof CapturedData)[] = [
      'projectName',
      'projectDescription',
      'coreFeatures',
      'targetAudience'
    ];

    // Other fields confirm if confidence < 0.8
    const threshold = highPriorityFields.includes(field) ? 0.9 : 0.8;

    // Don't confirm if confidence is too low (likely wrong extraction)
    if (confidence < 0.5) {
      return false;
    }

    // Don't confirm if updating existing value with similar content
    if (currentValue && this.isSimilarValue(currentValue, confidence)) {
      return false;
    }

    return confidence < threshold;
  }

  /**
   * Check if the new value is similar to the current value
   */
  private static isSimilarValue(currentValue: any, confidence: number): boolean {
    // If confidence is very high, assume it's an update rather than new info
    return confidence > 0.95;
  }

  /**
   * Get field importance level for UI styling
   */
  static getFieldImportance(field: keyof CapturedData): 'high' | 'medium' | 'low' {
    const highPriority: (keyof CapturedData)[] = [
      'projectName',
      'projectDescription',
      'coreFeatures',
      'targetAudience'
    ];

    const mediumPriority: (keyof CapturedData)[] = [
      'technicalRequirements'
    ];

    if (highPriority.includes(field)) return 'high';
    if (mediumPriority.includes(field)) return 'medium';
    return 'low';
  }

  /**
   * Generate contextual confirmation message based on conversation state
   */
  static generateContextualConfirmation(
    field: keyof CapturedData,
    value: any,
    confidence: number,
    conversationState: string,
    capturedData: CapturedData
  ): string {
    const baseMessage = this.generateConfirmationMessage(field, value, confidence);

    // Add contextual hints based on what's already captured
    const contextualHints: string[] = [];

    if (field === 'projectName' && capturedData.projectDescription) {
      contextualHints.push('This will help me create a more focused project blueprint.');
    }

    if (field === 'coreFeatures' && capturedData.targetAudience) {
      contextualHints.push('These features will be tailored for your target audience.');
    }

    if (field === 'targetAudience' && capturedData.coreFeatures.length > 0) {
      contextualHints.push('This will help me understand how to position your features.');
    }

    if (contextualHints.length > 0) {
      return `${baseMessage} ${contextualHints.join(' ')}`;
    }

    return baseMessage;
  }

  /**
   * Check if we should show a confirmation for multiple fields at once
   */
  static shouldBatchConfirm(
    functionCalls: Array<{ field: keyof CapturedData; confidence: number }>
  ): boolean {
    // If we have multiple high-confidence extractions, batch them
    const highConfidenceCount = functionCalls.filter(fc => fc.confidence > 0.8).length;
    return highConfidenceCount >= 2;
  }

  /**
   * Generate batch confirmation message
   */
  static generateBatchConfirmationMessage(
    functionCalls: Array<{ field: keyof CapturedData; value: any; confidence: number }>
  ): string {
    const items = functionCalls.map(fc => {
      const fieldLabels: Record<keyof CapturedData, string> = {
        projectName: 'project name',
        projectDescription: 'project description',
        coreFeatures: 'core features',
        targetAudience: 'target audience',
        technicalRequirements: 'technical requirements',
        timeline: 'timeline',
        budget: 'budget',
        successMetrics: 'success metrics'
      };

      const value = Array.isArray(fc.value)
        ? fc.value.slice(0, 2).join('", "') + (fc.value.length > 2 ? '...' : '')
        : fc.value;

      return `${fieldLabels[fc.field]}: "${value}"`;
    });

    return `I captured several details: ${items.join(', ')}. Please review and confirm these are correct.`;
  }
}



