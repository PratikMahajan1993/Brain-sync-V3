# Brain Sync - Tech Stack Documentation

## Overview

Brain Sync is a collaborative AI brainstorming platform built with modern web technologies, desktop application framework, and cloud infrastructure.

## Frontend Technologies

### Core Framework
- **React 18.2.0**: UI library with functional components and hooks
- **TypeScript 5.0+**: Type-safe JavaScript for better development experience
- **Vite 5.0**: Fast build tool and development server

### UI Libraries
- **Tailwind CSS 3.4**: Utility-first CSS framework for rapid UI development
- **Radix UI**: Accessible component primitives
  - `@radix-ui/react-dialog`
  - `@radix-ui/react-dropdown-menu`
  - `@radix-ui/react-tabs`
  - `@radix-ui/react-toast`
  - `@radix-ui/react-tooltip`
- **Lucide React**: Icon library
- **class-variance-authority**: Component variant management

### Canvas & Graphics
- **Konva 9.2.0**: 2D canvas library for interactive graphics
- **react-konva 18.2.0**: React bindings for Konva
- **Fabric 5.3.0**: Alternative canvas library (for additional features)

### State Management
- **Zustand 4.5.7**: Lightweight state management solution
  - Used for global application state
  - Project state, user state, conversation state

### Routing
- **React Router DOM 6.20.0**: Client-side routing and navigation

### Content Rendering
- **React Markdown 10.1.0**: Markdown rendering component
- **remark-gfm 4.0.1**: GitHub Flavored Markdown support

### Utilities
- **date-fns 2.30.0**: Date manipulation and formatting
- **uuid 9.0.0**: UUID generation
- **clsx**: Conditional className utility
- **tailwind-merge**: Tailwind class merging utility

## Desktop Application

### Tauri Framework
- **Tauri 2.9.2**: Rust-based desktop application framework
- **@tauri-apps/api 2.0.0**: JavaScript/TypeScript bindings for Tauri
- **@tauri-apps/cli 2.9.2**: Command-line tools for Tauri development

### Rust Backend
- **Cargo**: Rust package manager and build system
- **Tauri Core**: Native system integration
- Provides secure native OS access with JavaScript bridge

## Backend & Database

### Supabase Platform
- **Supabase JS SDK 2.38.0**: JavaScript client for Supabase
- **PostgreSQL**: Primary database
- **pgvector Extension**: Vector similarity search for embeddings
- **Supabase Realtime**: Real-time subscriptions for live updates
- **Supabase Auth**: Authentication and authorization
- **Supabase Storage**: File storage service
- **Supabase Edge Functions**: Serverless Deno functions

### Database Features
- Row Level Security (RLS) for data access control
- PostgreSQL functions for complex queries
- Vector search capabilities via pgvector
- Real-time subscriptions for collaborative features

## AI & Machine Learning

### Primary AI Provider
- **Google Gemini API**
  - **gemini-2.5-flash**: Default model for text generation
  - **gemini-embedding-001**: Embedding model for RAG
    - Supports 768, 1536, and 3072 dimensions
    - Default: 3072 dimensions
    - Task types: RETRIEVAL_DOCUMENT, RETRIEVAL_QUERY

### AI Integration
- **@google/generative-ai 0.2.0**: Official Google AI SDK
- Streaming responses for better UX
- Function calling support
- Custom API key management per agent

## Development Tools

### Build & Bundling
- **Vite 5.0**: Build tool and dev server
- **TypeScript**: Type checking
- **PostCSS 8.4**: CSS processing
- **Autoprefixer 10.4**: CSS vendor prefixing

### Code Quality
- **ESLint 8.57.0**: JavaScript/TypeScript linting
- **Prettier 3.0**: Code formatting
- **Husky 8.0**: Git hooks
- **lint-staged 15.0**: Pre-commit linting

### Testing
- **Vitest 1.6.1**: Unit testing framework
- **@testing-library/react 14.3.1**: React component testing
- **@testing-library/jest-dom 6.9.1**: DOM matchers
- **jsdom 24.1.3**: DOM environment for tests

### Additional Tools
- **Playwright 1.56.1**: End-to-end testing
- **pg 8.16.3**: PostgreSQL client for Node.js

## Real-time Communication

### WebSocket
- **Socket.io Client 4.7.0**: Real-time bidirectional communication
  - Used for collaborative features
  - Canvas synchronization
  - Chat updates

### Supabase Realtime
- Database change subscriptions
- Presence tracking
- Broadcast channels

## Data Visualization

- **vis-network 10.0.2**: Network graph visualization
- **vis-data 8.0.3**: Data utilities for visualization
- Used for knowledge graph visualization

## Architecture Patterns

### Frontend Architecture
- Component-based React architecture
- Custom hooks for reusable logic
- Zustand stores for state management
- Service layer for API interactions

### Backend Architecture
- Supabase as Backend-as-a-Service (BaaS)
- Edge Functions for serverless compute
- PostgreSQL with pgvector for vector operations
- RLS policies for security

### AI Integration Architecture
- Service layer abstraction for AI calls
- Context assembly service for RAG
- Streaming support for real-time responses
- Per-agent API key management

## Development Workflow

### Scripts Available
- `npm run dev`: Start development server
- `npm run tauri:dev`: Start Tauri development mode
- `npm run build`: Build for production
- `npm run tauri:build`: Build desktop application
- `npm run lint`: Run ESLint
- `npm run test`: Run tests with Vitest

### Environment Variables
- `VITE_SUPABASE_URL`: Supabase project URL
- `VITE_SUPABASE_ANON_KEY`: Supabase anonymous key
- `VITE_GEMINI_API_KEY`: Google Gemini API key

## Platform Support

### Desktop
- Windows (via Tauri)
- macOS (via Tauri)
- Linux (via Tauri)

### Web
- Modern browsers (Chrome, Firefox, Safari, Edge)
- Progressive Web App (PWA) capabilities via Tauri

## Performance Considerations

### Frontend
- Vite for fast HMR (Hot Module Replacement)
- React 18 concurrent features
- Code splitting and lazy loading
- Optimized bundle sizes

### Database
- Indexed queries for performance
- Vector indexes (IVFFlat) for similarity search
- Query optimization with prepared statements

### AI
- Streaming responses to reduce perceived latency
- Batch processing for embeddings
- Caching strategies for repeated queries

## Security

### Authentication
- Supabase Auth with JWT tokens
- Row Level Security (RLS) policies
- Encrypted API key storage

### Data Protection
- HTTPS for all API calls
- Encrypted storage for sensitive data
- Input validation and sanitization

## Dependencies Summary

### Production Dependencies
- React ecosystem (React, React DOM, React Router)
- UI libraries (Radix UI, Tailwind, Konva)
- State management (Zustand)
- Backend client (Supabase)
- AI SDK (Google Generative AI)
- Desktop framework (Tauri)
- Utilities (date-fns, uuid, clsx)

### Development Dependencies
- Build tools (Vite, TypeScript)
- Code quality (ESLint, Prettier)
- Testing (Vitest, Testing Library)
- Git hooks (Husky, lint-staged)

## Version Requirements

- **Node.js**: >= 18.0.0
- **npm**: >= 9.0.0
- **Rust**: Latest stable (for Tauri)
- **Tauri CLI**: Installed globally via npm

## Future Considerations

- Potential migration to other AI providers (OpenAI, Anthropic)
- Additional canvas libraries if needed
- GraphQL support if required
- Microservices migration if scale demands







