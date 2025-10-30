-- Update existing agents to use Gemini 2.5 Flash instead of 2.0-flash-exp
UPDATE ai_specialists
SET model = 'gemini-2.5-flash'
WHERE model = 'gemini-2.0-flash-exp';

-- Also update the provider configs if they exist
UPDATE ai_specialists
SET provider_config = jsonb_set(
  provider_config,
  '{default_model}',
  '"gemini-2.5-flash"'
)
WHERE provider = 'gemini'
AND provider_config->>'default_model' = 'gemini-2.0-flash-exp';

