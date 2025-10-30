# API Key Setup Guide

## Environment Variables Setup

Create a `.env.local` file in the project root with the following variables:

```bash
# Supabase Configuration (already configured)
VITE_SUPABASE_URL=your_supabase_url_here
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key_here

# AI Provider API Keys
VITE_GEMINI_API_KEY=your_gemini_api_key_here
VITE_OPENAI_API_KEY=your_openai_api_key_here
VITE_ANTHROPIC_API_KEY=your_anthropic_api_key_here

# Development Settings
VITE_APP_ENV=development
VITE_DEBUG_MODE=true
```

## Supabase Secrets Setup (Recommended for Production)

1. Go to your Supabase project dashboard
2. Navigate to Settings > API
3. Go to the "Secrets" section
4. Add the following secrets:
   - `GEMINI_API_KEY`: Your Google Gemini API key
   - `OPENAI_API_KEY`: Your OpenAI API key (optional)
   - `ANTHROPIC_API_KEY`: Your Anthropic API key (optional)

## Getting API Keys

### Google Gemini API Key
1. Go to [Google AI Studio](https://aistudio.google.com/)
2. Sign in with your Google account
3. Click "Get API Key" in the left sidebar
4. Create a new API key
5. Copy the key and add it to your environment variables

### OpenAI API Key (Optional)
1. Go to [OpenAI Platform](https://platform.openai.com/)
2. Sign in to your account
3. Go to API Keys section
4. Create a new secret key
5. Copy the key and add it to your environment variables

### Anthropic API Key (Optional)
1. Go to [Anthropic Console](https://console.anthropic.com/)
2. Sign in to your account
3. Go to API Keys section
4. Create a new API key
5. Copy the key and add it to your environment variables

## Testing API Keys

The application will automatically test API keys when you create or update agents. You can also test them manually using the API Key Service.

## Security Notes

- Never commit API keys to version control
- Use environment variables for development
- Use Supabase secrets for production
- Rotate API keys regularly
- Monitor API key usage and costs

