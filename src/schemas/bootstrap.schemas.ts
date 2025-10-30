import { z } from 'zod';

export const ProjectSettingsSchema = z.object({
  projectName: z.string().min(3, 'Name must be at least 3 characters'),
  projectDescription: z.string().min(10, 'Description must be at least 10 characters'),
  missionStatement: z.string().min(20, 'Mission statement must be at least 20 characters'),
  highLevelGoals: z.array(z.string()).min(1, 'At least one goal is required'),
  timeline: z.string().optional(),
  stakeholders: z.array(z.string()).optional(),
  constraints: z.array(z.string()).optional()
});

export const KnowledgeFileSchema = z.object({
  title: z.string().min(5, 'Title must be at least 5 characters'),
  category: z.string().min(1, 'Category is required'),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  currentContent: z.string().min(200, 'Content must be at least 200 words'),
  tags: z.array(z.string()).optional()
});

export const AIAgentSchema = z.object({
  name: z.string().min(3, 'Name must be at least 3 characters'),
  description: z.string().min(20, 'Description must be at least 20 characters'),
  provider: z.enum(['gemini', 'openai', 'anthropic']),
  model: z.string().min(1, 'Model is required'),
  system_prompt: z.string().min(50, 'System prompt must be at least 50 characters'),
  capabilities: z.array(z.string()).min(1, 'At least one capability is required'),
  usageGuidelines: z.string().min(100, 'Usage guidelines must be at least 100 characters').optional()
});

export const BasicAgentInfoSchema = z.object({
  id: z.string().min(1, 'ID is required'),
  name: z.string().min(3, 'Name must be at least 3 characters'),
  description: z.string().min(20, 'Description must be at least 20 characters'),
  capabilities: z.array(z.string()).min(1, 'At least one capability is required'),
  priority: z.number().min(1).max(5, 'Priority must be between 1 and 5')
});

export const ProjectMetadataSchema = z.object({
  timeline: z.string().optional(),
  stakeholders: z.array(z.string()).optional(),
  constraints: z.array(z.string()).optional(),
  branding: z.object({
    primaryColor: z.string().optional(),
    secondaryColor: z.string().optional(),
    logo: z.string().optional()
  }).optional()
});

export const GoalPrioritySchema = z.object({
  goal: z.string().min(1, 'Goal is required'),
  priority: z.number().min(1).max(5, 'Priority must be between 1 and 5'),
  order: z.number().min(0, 'Order must be non-negative')
});

export const KnowledgeFileTemplateSchema = z.object({
  id: z.string().min(1, 'ID is required'),
  template_name: z.string().min(1, 'Template name is required'),
  industry: z.string().min(1, 'Industry is required'),
  category: z.string().min(1, 'Category is required'),
  template_structure: z.object({
    headings: z.array(z.string()),
    guidance: z.string()
  }),
  is_default: z.boolean(),
  use_count: z.number().min(0)
});

export const FileRelationshipSchema = z.object({
  sourceFileId: z.string().min(1, 'Source file ID is required'),
  targetFileId: z.string().min(1, 'Target file ID is required'),
  relationshipType: z.enum(['depends_on', 'references', 'extends', 'conflicts_with']),
  description: z.string().optional()
});

export const BootstrapErrorSchema = z.object({
  id: z.string().min(1, 'ID is required'),
  session_id: z.string().min(1, 'Session ID is required'),
  step_number: z.number().min(1).max(7, 'Step number must be between 1 and 7'),
  error_type: z.string().min(1, 'Error type is required'),
  error_message: z.string().min(1, 'Error message is required'),
  error_details: z.any().optional(),
  retry_count: z.number().min(0),
  resolved: z.boolean(),
  created_at: z.string()
});

export const ValidationWarningSchema = z.object({
  id: z.string().min(1, 'ID is required'),
  type: z.enum(['knowledge_file_too_short', 'no_agents', 'missing_metadata', 'duplicate_names']),
  message: z.string().min(1, 'Message is required'),
  severity: z.enum(['low', 'medium', 'high']),
  fixable: z.boolean(),
  step: z.number().min(1).max(7).optional()
});

export const ValidationStatusSchema = z.object({
  settings: z.enum(['valid', 'invalid', 'warning']),
  knowledge: z.enum(['valid', 'invalid', 'warning']),
  agents: z.enum(['valid', 'invalid', 'warning'])
});

// Validation helper functions
export function validateProjectSettings(data: unknown) {
  return ProjectSettingsSchema.safeParse(data);
}

export function validateKnowledgeFile(data: unknown) {
  return KnowledgeFileSchema.safeParse(data);
}

export function validateAIAgent(data: unknown) {
  return AIAgentSchema.safeParse(data);
}

export function validateBasicAgentInfo(data: unknown) {
  return BasicAgentInfoSchema.safeParse(data);
}

export function validateProjectMetadata(data: unknown) {
  return ProjectMetadataSchema.safeParse(data);
}

export function validateGoalPriority(data: unknown) {
  return GoalPrioritySchema.safeParse(data);
}

export function validateKnowledgeFileTemplate(data: unknown) {
  return KnowledgeFileTemplateSchema.safeParse(data);
}

export function validateFileRelationship(data: unknown) {
  return FileRelationshipSchema.safeParse(data);
}

export function validateBootstrapError(data: unknown) {
  return BootstrapErrorSchema.safeParse(data);
}

export function validateValidationWarning(data: unknown) {
  return ValidationWarningSchema.safeParse(data);
}

export function validateValidationStatus(data: unknown) {
  return ValidationStatusSchema.safeParse(data);
}

// Utility function to get validation errors as user-friendly messages
export function getValidationErrors(result: z.SafeParseReturnType<any, any>): string[] {
  if (result.success) return [];

  return result.error.errors.map(err => {
    const path = err.path.length > 0 ? `${err.path.join('.')}: ` : '';
    return `${path}${err.message}`;
  });
}

