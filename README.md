# Brain Sync

A collaborative AI brainstorming platform built with Tauri, React, and Supabase.

## Features

- 🎨 **Infinite Canvas**: Real-time collaborative canvas for brainstorming
- 🤖 **AI Specialists**: User-configurable AI agents with custom API keys
- 💬 **Real-time Chat**: Collaborative chat with AI specialists
- 🧠 **Synapse AI**: Proactive intelligence monitoring and suggestions
- 📁 **Knowledge Management**: RAG-powered knowledge files with embeddings
- 🔒 **Secure**: API keys stored securely in Supabase

## Tech Stack

- **Frontend**: React + TypeScript + Tailwind CSS
- **Desktop**: Tauri (Rust)
- **Backend**: Supabase (PostgreSQL + pgvector)
- **AI**: Gemini 2.5 Flash (default), user-configurable providers
- **Real-time**: Supabase Realtime
- **State**: Zustand
- **Canvas**: Konva.js

## Prerequisites

Before you begin, ensure you have the following installed:

1. **Node.js** (v18 or higher)
2. **Rust** (latest stable)
3. **Tauri CLI**: `npm install -g @tauri-apps/cli`
4. **Supabase CLI**: `npm install -g supabase`
5. **Git**

## Setup Instructions

### 1. Clone and Install Dependencies

```bash
git clone <repository-url>
cd brain-sync
npm install
```

### 2. Supabase Setup

1. Create a new Supabase project
2. Run the SQL setup script (see `supabase-setup.sql`)
3. Set up your environment variables

### 3. Environment Variables

Create a `.env.local` file:

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_GEMINI_API_KEY=your_gemini_api_key
```

### 4. Development

```bash
# Start the development server
npm run tauri:dev

# Or run frontend only
npm run dev
```

### 5. Building

```bash
# Build for production
npm run tauri:build
```

## Project Structure

```
src/
├── components/          # React components
├── hooks/              # Custom React hooks
├── stores/             # Zustand stores
├── services/           # API services
├── types/              # TypeScript type definitions
├── utils/              # Utility functions
└── canvas/             # Canvas-related components

src-tauri/
├── src/                # Rust source code
├── Cargo.toml          # Rust dependencies
└── tauri.conf.json     # Tauri configuration
```

## Development Workflow

1. **Code Quality**: ESLint + Prettier + Husky pre-commit hooks
2. **Testing**: Vitest for unit tests
3. **Type Safety**: TypeScript strict mode
4. **AI Integration**: Secure API key management
5. **Real-time**: Supabase Realtime for collaboration

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and linting
5. Submit a pull request

## License

MIT License - see LICENSE file for details
