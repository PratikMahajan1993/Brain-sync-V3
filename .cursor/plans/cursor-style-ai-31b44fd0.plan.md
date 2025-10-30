<!-- 31b44fd0-9697-4c48-8bb5-9629ac222673 f9223262-1c5f-4369-9b93-688b41003af4 -->
# Brain Sync: Cursor-Style AI Collaborative Platform - Implementation Plan

## Vision Summary

Transform Brain Sync into a sophisticated collaborative AI platform featuring:

- **Cursor-style chat modes**: Agent Mode → Plan Mode → Chat Mode
- **Infinite canvas** (Konva.js) with real-time collaboration via WebSocket
- **Cross-user hybrid chat**: Team chat + AI agent invocation
- **Synapse conductor agent**: Smart hybrid monitoring + orchestration
- **Intelligent context management**: Token budgets + hierarchical context
- **Ephemeral todo system**: Session-based, AI-managed task tracking

---

## Phase 1: Database Schema & Core Architecture (Week 1)

### 1.1 New Database Tables

**Create Migration: `add_collaborative_features.sql`**

```sql
-- Team Chat System (cross-user messaging)
CREATE TABLE team_chat_rooms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    room_type TEXT CHECK (room_type IN ('general', 'topic', 'ai_session')),
    created_by UUID REFERENCES profiles(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE team_chat_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id UUID REFERENCES team_chat_rooms(id) ON DELETE CASCADE,
    sender_id UUID REFERENCES profiles(id),
    content TEXT NOT NULL,
    message_metadata JSONB DEFAULT '{}', -- can include AI agent invocations
    parent_message_id UUID REFERENCES team_chat_messages(id), -- for threads
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Chat Mode Tracking
CREATE TABLE conversation_modes (
    conversation_id UUID PRIMARY KEY REFERENCES conversations(id) ON DELETE CASCADE,
    current_mode TEXT CHECK (current_mode IN ('agent', 'plan', 'chat')) DEFAULT 'chat',
    mode_metadata JSONB DEFAULT '{}',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Ephemeral Todos (stored in conversation_metadata, but indexed for queries)
CREATE TABLE conversation_todos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE,
    todo_content TEXT NOT NULL,
    status TEXT CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled')),
    priority INTEGER DEFAULT 0,
    created_by_agent BOOLEAN DEFAULT true,
    token_estimate INTEGER, -- estimated tokens needed for this todo
    created_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

-- Context Snapshots for token budget management
CREATE TABLE context_snapshots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE,
    snapshot_type TEXT CHECK (snapshot_type IN ('full', 'summary', 'compressed')),
    content TEXT NOT NULL,
    token_count INTEGER NOT NULL,
    source_message_range INT4RANGE, -- tracks which messages this summarizes
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Presence tracking for real-time collaboration
CREATE TABLE user_presence (
    user_id UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
    status TEXT CHECK (status IN ('online', 'away', 'offline')),
    current_location JSONB, -- {type: 'canvas', 'chat', canvasId: 'xxx'}
    last_activity_at TIMESTAMPTZ DEFAULT NOW()
);

-- Canvas elements (already exists, but ensure these columns)
ALTER TABLE canvas_elements ADD COLUMN IF NOT EXISTS locked_by UUID REFERENCES profiles(id);
ALTER TABLE canvas_elements ADD COLUMN IF NOT EXISTS version INTEGER DEFAULT 1;

-- Synapse monitoring events
CREATE TABLE synapse_monitoring_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
    event_type TEXT CHECK (event_type IN ('knowledge_conflict', 'pattern_detected', 'gap_identified')),
    severity TEXT CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    description TEXT NOT NULL,
    suggested_actions JSONB DEFAULT '[]',
    auto_triggered BOOLEAN DEFAULT true,
    status TEXT CHECK (status IN ('pending', 'acknowledged', 'resolved', 'dismissed')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Agent orchestration sessions (for conductor pattern)
CREATE TABLE orchestration_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE,
    orchestration_mode TEXT CHECK (orchestration_mode IN ('sequential', 'parallel', 'conductor')),
    participating_agents UUID[] NOT NULL,
    conductor_agent_id UUID REFERENCES ai_specialists(id), -- Synapse by default
    session_state JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);
```

**Indexes:**

```sql
CREATE INDEX idx_team_chat_messages_room ON team_chat_messages(room_id, created_at DESC);
CREATE INDEX idx_conversation_todos_status ON conversation_todos(conversation_id, status);
CREATE INDEX idx_context_snapshots_conversation ON context_snapshots(conversation_id, created_at DESC);
CREATE INDEX idx_user_presence_project ON user_presence(project_id, status);
CREATE INDEX idx_synapse_events_severity ON synapse_monitoring_events(project_id, severity, status);
```

### 1.2 Update Existing Tables

```sql
-- Add chat mode support to conversations
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS active_mode TEXT DEFAULT 'chat';
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS token_budget INTEGER DEFAULT 8000;
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS tokens_used INTEGER DEFAULT 0;

-- Enhanced message tracking
ALTER TABLE messages ADD COLUMN IF NOT EXISTS tokens_consumed INTEGER;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS context_snapshot_id UUID REFERENCES context_snapshots(id);
```

---

## Phase 2: WebSocket Server for Canvas Collaboration (Week 1-2)

### 2.1 WebSocket Server Setup

**Create:** `websocket-server/` directory (separate from main app)

**Files to create:**

- `websocket-server/package.json`
- `websocket-server/src/index.ts` - Main server
- `websocket-server/src/rooms/canvasRoom.ts` - Canvas room logic
- `websocket-server/src/auth/supabaseAuth.ts` - Auth verification
- `websocket-server/src/types/events.ts` - Event types

**Key Implementation (`websocket-server/src/index.ts`):**

```typescript
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { createClient } from '@supabase/supabase-js';

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: process.env.ALLOWED_ORIGINS?.split(',') },
  transports: ['websocket', 'polling']
});

// Canvas collaboration handlers
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  
  // Canvas room join
  socket.on('canvas:join', async ({ projectId, userId, token }) => {
    // Verify via Supabase
    const isValid = await verifyUserAccess(token, projectId);
    if (!isValid) return socket.disconnect();
    
    socket.join(`canvas:${projectId}`);
    socket.data = { userId, projectId };
    
    // Broadcast user joined
    socket.to(`canvas:${projectId}`).emit('canvas:user-joined', {
      userId,
      timestamp: Date.now()
    });
  });
  
  // Real-time canvas updates
  socket.on('canvas:update', (changes) => {
    const { projectId } = socket.data;
    socket.to(`canvas:${projectId}`).emit('canvas:changes', {
      userId: socket.data.userId,
      changes,
      timestamp: Date.now()
    });
  });
  
  // Cursor position tracking
  socket.on('canvas:cursor', (position) => {
    socket.to(`canvas:${socket.data.projectId}`).emit('canvas:cursor-update', {
      userId: socket.data.userId,
      ...position
    });
  });
  
  // Element locking
  socket.on('canvas:lock-element', async ({ elementId }) => {
    // Store lock in Supabase
    await lockElement(elementId, socket.data.userId);
    socket.to(`canvas:${socket.data.projectId}`).emit('canvas:element-locked', {
      elementId,
      userId: socket.data.userId
    });
  });
});

httpServer.listen(process.env.PORT || 3001);
```

### 2.2 Client-Side WebSocket Integration

**Create:** `src/services/CanvasWebSocketService.ts`

```typescript
import { io, Socket } from 'socket.io-client';

export class CanvasWebSocketService {
  private socket: Socket | null = null;
  
  connect(projectId: string, token: string, userId: string) {
    this.socket = io(import.meta.env.VITE_WS_URL, {
      auth: { token },
      transports: ['websocket']
    });
    
    this.socket.emit('canvas:join', { projectId, userId, token });
    
    return this.socket;
  }
  
  onCanvasUpdate(callback: (changes: any) => void) {
    this.socket?.on('canvas:changes', callback);
  }
  
  broadcastUpdate(changes: any) {
    this.socket?.emit('canvas:update', changes);
  }
  
  disconnect() {
    this.socket?.disconnect();
  }
}
```

**Deploy to Railway:**

1. Push `websocket-server/` to separate repo
2. Connect to Railway
3. Set env vars: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `ALLOWED_ORIGINS`
4. Railway auto-deploys on push

---

## Phase 3: Infinite Canvas with Konva.js (Week 2)

### 3.1 Canvas Components

**Create:**

- `src/components/canvas/InfiniteCanvas.tsx` - Main canvas component
- `src/components/canvas/CanvasToolbar.tsx` - Drawing tools
- `src/components/canvas/CanvasElement.tsx` - Individual elements
- `src/components/canvas/CollaboratorCursors.tsx` - Real-time cursors
- `src/hooks/useCanvasSync.ts` - WebSocket sync hook
- `src/services/CanvasService.ts` - Canvas CRUD operations

**Key Features:**

```typescript
// useCanvasSync.ts - Handles real-time synchronization
export function useCanvasSync(projectId: string) {
  const [elements, setElements] = useState<CanvasElement[]>([]);
  const wsService = useRef(new CanvasWebSocketService());
  
  useEffect(() => {
    // Connect to WebSocket
    const socket = wsService.current.connect(projectId, token, userId);
    
    // Listen for remote changes
    socket.on('canvas:changes', (changes) => {
      setElements(prev => applyChanges(prev, changes));
    });
    
    return () => wsService.current.disconnect();
  }, [projectId]);
  
  const updateElement = (elementId: string, updates: Partial<CanvasElement>) => {
    // Optimistic update
    setElements(prev => prev.map(el => 
      el.id === elementId ? { ...el, ...updates } : el
    ));
    
    // Broadcast to others
    wsService.current.broadcastUpdate({ elementId, updates });
    
    // Persist to Supabase (debounced)
    debouncedSave(elementId, updates);
  };
  
  return { elements, updateElement };
}
```

---

## Phase 4: Chat Modes System (Week 2-3)

### 4.1 Chat Mode Components

**Create:**

- `src/components/chat/ChatModeSelector.tsx` - Mode switcher UI
- `src/components/chat/AgentMode.tsx` - Agent-specific chat
- `src/components/chat/PlanMode.tsx` - Planning interface with todos
- `src/components/chat/GeneralChatMode.tsx` - General discussion
- `src/services/ChatModeService.ts` - Mode management

**Mode Definitions:**

**Agent Mode:**

- Direct conversation with single AI specialist
- Full access to knowledge base (chunk-level search)
- Can create todos, edit them autonomously
- Context: Recent messages + relevant knowledge + cross-agent insights

**Plan Mode:**

- AI generates structured execution plan
- Automatic todo creation and breakdown
- Can invoke other agents for specific subtasks
- Shows plan visualization (tree/list view)
- Context: Project goals + recent plans + similar past plans

**Chat Mode:**

- General discussion mode
- Can @mention multiple agents
- Synapse can auto-suggest relevant agents
- Context: Recent messages + project context only

### 4.2 Mode Switching Logic

**Create:** `src/services/ChatModeService.ts`

```typescript
export class ChatModeService {
  static async switchMode(
    conversationId: string, 
    newMode: 'agent' | 'plan' | 'chat'
  ) {
    // Update database
    await supabase
      .from('conversation_modes')
      .upsert({ 
        conversation_id: conversationId, 
        current_mode: newMode,
        updated_at: new Date().toISOString()
      });
    
    // Clear todos if switching away from plan mode
    if (newMode !== 'plan') {
      await this.archiveTodos(conversationId);
    }
    
    // Initialize mode-specific context
    if (newMode === 'plan') {
      await this.initializePlanningContext(conversationId);
    }
  }
  
  static async initializePlanningContext(conversationId: string) {
    // Create initial planning prompt
    const planningPrompt = `You are now in Plan Mode. Your role is to:
1. Break down user requests into actionable todos
2. Estimate token budgets for each todo
3. Coordinate with other agents if needed
4. Track progress and adjust plans dynamically

Current project context: [loaded from DB]
`;
    return planningPrompt;
  }
}
```

---

## Phase 5: Ephemeral Todo System (Week 3)

### 5.1 Todo Management Service

**Create:** `src/services/TodoService.ts`

```typescript
export interface ConversationTodo {
  id: string;
  conversation_id: string;
  todo_content: string;
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  priority: number;
  created_by_agent: boolean;
  token_estimate?: number;
  created_at: string;
  completed_at?: string;
}

export class TodoService {
  // AI agent can autonomously manage todos
  static async createTodo(
    conversationId: string, 
    content: string, 
    options: { priority?: number; tokenEstimate?: number }
  ): Promise<ConversationTodo> {
    const { data, error } = await supabase
      .from('conversation_todos')
      .insert({
        conversation_id: conversationId,
        todo_content: content,
        priority: options.priority || 0,
        token_estimate: options.tokenEstimate,
        created_by_agent: true,
        status: 'pending'
      })
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }
  
  static async updateTodoStatus(
    todoId: string, 
    status: ConversationTodo['status']
  ) {
    await supabase
      .from('conversation_todos')
      .update({ 
        status,
        ...(status === 'completed' && { completed_at: new Date().toISOString() })
      })
      .eq('id', todoId);
  }
  
  // Get active todos for context assembly
  static async getActiveTodos(conversationId: string) {
    const { data } = await supabase
      .from('conversation_todos')
      .select('*')
      .eq('conversation_id', conversationId)
      .in('status', ['pending', 'in_progress'])
      .order('priority', { ascending: false });
    
    return data || [];
  }
}
```

### 5.2 Todo UI Components

**Create:**

- `src/components/chat/TodoList.tsx` - Display active todos
- `src/components/chat/TodoItem.tsx` - Individual todo with status
- `src/components/chat/TodoCreationModal.tsx` - Manual todo creation

---

## Phase 6: Enhanced Context Assembly (Week 3-4)

### 6.1 Token Budget System

**Update:** `src/services/ContextAssemblyService.ts`

Add token budget management:

```typescript
export class ContextAssemblyService {
  // Token budget allocation strategy
  private static readonly TOKEN_ALLOCATION = {
    systemPrompt: 500,
    projectContext: 300,
    recentMessages: 2000,
    knowledge: 2000,
    crossAgent: 500,
    todos: 200,
    buffer: 500
  };
  
  static async assembleContextWithBudget(
    query: string,
    conversationId: string,
    options: {
      totalBudget: number;
      mode: 'agent' | 'plan' | 'chat';
    }
  ): Promise<AssembledContext> {
    const budget = options.totalBudget;
    const allocation = this.adjustAllocationForMode(options.mode);
    
    // 1. System prompt (fixed cost)
    const systemContext = await this.getSystemContext(allocation.systemPrompt);
    
    // 2. Recent messages (hierarchical: full recent, summarized old)
    const messageContext = await this.getHierarchicalMessages(
      conversationId, 
      allocation.recentMessages
    );
    
    // 3. Knowledge (chunk-level, adaptive retrieval)
    const knowledgeContext = await this.getAdaptiveKnowledge(
      query,
      allocation.knowledge
    );
    
    // 4. Active todos (in plan mode)
    const todoContext = options.mode === 'plan' 
      ? await this.getTodoContext(conversationId, allocation.todos)
      : null;
    
    // 5. Assemble and optimize
    return this.optimizeContext({
      system: systemContext,
      messages: messageContext,
      knowledge: knowledgeContext,
      todos: todoContext,
      totalBudget: budget
    });
  }
  
  // Hierarchical message retrieval
  private static async getHierarchicalMessages(
    conversationId: string,
    tokenBudget: number
  ) {
    // Get recent 10 messages (full text)
    const recentMessages = await this.getRecentMessages(conversationId, 10);
    const recentTokens = this.estimateTokens(recentMessages);
    
    if (recentTokens >= tokenBudget) {
      return recentMessages.slice(0, this.fitToBudget(recentMessages, tokenBudget));
    }
    
    // Remaining budget for summaries
    const remainingBudget = tokenBudget - recentTokens;
    
    // Get conversation summaries for older context
    const summaries = await this.getConversationSummaries(
      conversationId, 
      remainingBudget
    );
    
    return [...summaries, ...recentMessages];
  }
}
```

### 6.2 Conversation Summarization

**Create:** `src/services/ConversationSummarizationService.ts`

```typescript
export class ConversationSummarizationService {
  // Auto-summarize when conversation exceeds threshold
  static async autoSummarize(conversationId: string) {
    const messages = await this.getUnsummarizedMessages(conversationId);
    
    if (messages.length < 20) return; // Not enough to summarize
    
    // Use Gemini to create summary
    const summary = await this.createSummary(messages);
    
    // Store summary snapshot
    await supabase
      .from('context_snapshots')
      .insert({
        conversation_id: conversationId,
        snapshot_type: 'summary',
        content: summary,
        token_count: this.estimateTokens(summary),
        source_message_range: `[${messages[0].id},${messages[messages.length-1].id}]`
      });
  }
  
  private static async createSummary(messages: any[]) {
    const prompt = `Summarize this conversation, preserving:
- Key decisions made
- Important facts established  
- Action items identified
- Unresolved questions

Conversation:
${messages.map(m => `${m.sender_type}: ${m.content}`).join('\n')}`;
    
    // Call Gemini
    const response = await GeminiClient.generate(prompt);
    return response.content;
  }
}
```

---

## Phase 7: Cross-User Hybrid Chat (Week 4)

### 7.1 Team Chat Components

**Create:**

- `src/components/teamchat/TeamChatRoom.tsx` - Main chat room
- `src/components/teamchat/TeamChatSidebar.tsx` - Room list
- `src/components/teamchat/AIAgentInvocation.tsx` - @mention AI in team chat
- `src/services/TeamChatService.ts` - Team chat operations

### 7.2 Team Chat with AI Integration

**Key Feature:** Users can @mention AI agents in team chat, which creates temporary AI session

```typescript
// TeamChatService.ts
export class TeamChatService {
  static async sendMessage(
    roomId: string, 
    content: string,
    mentionedAgents?: string[]
  ) {
    // Save user message
    const { data: message } = await supabase
      .from('team_chat_messages')
      .insert({
        room_id: roomId,
        sender_id: userId,
        content,
        message_metadata: { mentioned_agents: mentionedAgents }
      })
      .select()
      .single();
    
    // If agents mentioned, create AI session
    if (mentionedAgents && mentionedAgents.length > 0) {
      await this.invokeAgentsInTeamChat(roomId, message.id, mentionedAgents, content);
    }
    
    // Broadcast via Supabase Realtime
    return message;
  }
  
  private static async invokeAgentsInTeamChat(
    roomId: string,
    messageId: string,
    agentIds: string[],
    query: string
  ) {
    // Create ephemeral orchestration session
    const { data: session } = await supabase
      .from('orchestration_sessions')
      .insert({
        conversation_id: null, // Team chat doesn't use conversations
        orchestration_mode: 'conductor',
        participating_agents: agentIds,
        conductor_agent_id: SYNAPSE_AGENT_ID,
        session_state: { team_chat_room: roomId, trigger_message: messageId }
      })
      .select()
      .single();
    
    // Synapse coordinates responses
    await SynapseOrchestratorService.coordinate(session.id, query);
  }
}
```

### 7.3 Real-time Team Chat via Supabase Realtime

```typescript
// Subscribe to team chat updates
const channel = supabase
  .channel(`team_chat:${roomId}`)
  .on('postgres_changes', {
    event: 'INSERT',
    schema: 'public',
    table: 'team_chat_messages',
    filter: `room_id=eq.${roomId}`
  }, (payload) => {
    setMessages(prev => [...prev, payload.new]);
  })
  .subscribe();
```

---

## Phase 8: Synapse Conductor Agent (Week 4-5)

### 8.1 Synapse Orchestrator Service

**Create:** `src/services/SynapseOrchestratorService.ts`

```typescript
export class SynapseOrchestratorService {
  // Conductor pattern: Synapse coordinates multiple agents
  static async coordinate(sessionId: string, userQuery: string) {
    const session = await this.getSession(sessionId);
    const { participating_agents, orchestration_mode } = session;
    
    // Synapse analyzes query and determines strategy
    const strategy = await this.analyzeQuery(userQuery, participating_agents);
    
    if (orchestration_mode === 'conductor') {
      return await this.conductorMode(sessionId, userQuery, strategy);
    }
  }
  
  private static async conductorMode(
    sessionId: string,
    query: string,
    strategy: OrchestrationStrategy
  ) {
    // Synapse creates sub-queries for each agent
    const subQueries = await this.decompose Query(query, strategy);
    
    // Invoke agents based on strategy
    const responses = [];
    for (const sq of subQueries) {
      const response = await AICallService.callAgent(sq.agentId, sq.query);
      responses.push(response);
      
      // Update session state
      await this.updateSessionState(sessionId, {
        [`agent_${sq.agentId}_response`]: response
      });
    }
    
    // Synapse synthesizes final response
    const finalResponse = await this.synthesizeResponses(query, responses);
    
    return finalResponse;
  }
  
  private static async decomposeQuery(query: string, strategy: OrchestrationStrategy) {
    const prompt = `As Synapse, decompose this user query into sub-tasks for specialized agents:

User Query: ${query}

Available Agents:
${strategy.agents.map(a => `- ${a.name}: ${a.capabilities.join(', ')}`).join('\n')}

Return JSON array of sub-queries:
[
  { "agentId": "xxx", "query": "specific question for this agent", "reasoning": "why this agent" }
]`;
    
    const response = await GeminiClient.generate(prompt);
    return JSON.parse(response.content);
  }
}
```

### 8.2 Synapse Smart Hybrid Monitoring

**Create:** `src/services/SynapseMonitoringService.ts`

```typescript
export class SynapseMonitoringService {
  private static isMonitoring = false;
  
  // Start passive monitoring for critical events
  static startPassiveMonitoring(projectId: string) {
    if (this.isMonitoring) return;
    this.isMonitoring = true;
    
    // Subscribe to all project conversations
    const channel = supabase
      .channel(`synapse_monitor:${projectId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=in.(${conversationIds})`
      }, async (payload) => {
        await this.analyzeMessage(payload.new);
      })
      .subscribe();
    
    // Also subscribe to knowledge file changes
    supabase
      .channel(`knowledge_monitor:${projectId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'knowledge_files'
      }, async (payload) => {
        await this.analyzeKnowledgeForConflicts(payload.new);
      })
      .subscribe();
  }
  
  // Critical event detection
  private static async analyzeMessage(message: any) {
    // Check for knowledge conflicts
    const conflicts = await this.detectKnowledgeConflicts(message.content);
    
    if (conflicts.length > 0) {
      // Create monitoring event
      await supabase
        .from('synapse_monitoring_events')
        .insert({
          project_id: message.project_id,
          event_type: 'knowledge_conflict',
          severity: 'high',
          description: `Detected ${conflicts.length} potential conflicts in conversation`,
          suggested_actions: conflicts.map(c => ({
            action: 'review_knowledge',
            file_ids: c.conflicting_files
          }))
        });
      
      // Notify user via toast/notification
      this.notifyUser(message.project_id, 'Knowledge conflict detected');
    }
  }
  
  // On-demand deep analysis
  static async performDeepAnalysis(projectId: string) {
    // Analyze all knowledge base
    const patterns = await this.detectPatterns(projectId);
    const gaps = await this.identifyKnowledgeGaps(projectId);
    const suggestions = await this.generateSuggestions(patterns, gaps);
    
    // Store results
    for (const suggestion of suggestions) {
      await SynapseService.createSuggestion(projectId, suggestion);
    }
    
    return { patterns, gaps, suggestions };
  }
}
```

---

## Phase 9: Frontend Integration & UI (Week 5-6)

### 9.1 Main Layout Redesign

**Update:** `src/App.tsx`

Add new layout with:

- **Left Sidebar**: Project navigation + Team chat rooms
- **Center Panel**: Canvas OR Chat (tab-based switching)
- **Right Sidebar**: Synapse insights + Active todos + Collaborators

### 9.2 Key UI Components

**Create:**

- `src/components/layout/CollaborativeLayout.tsx` - Main layout
- `src/components/navigation/ProjectSwitcher.tsx` - Quick project switching
- `src/components/presence/ActiveCollaborators.tsx` - Who's online
- `src/components/synapse/SynapseInsightsPanel.tsx` - Real-time insights
- `src/components/synapse/MonitoringEventsList.tsx` - Critical alerts

---

## Phase 10: Testing & Optimization (Week 6-7)

### 10.1 Performance Optimization

- Implement message pagination (load on scroll)
- Add debounced canvas updates (max 60fps sync)
- Use React.memo for expensive components
- Implement virtual scrolling for large todo lists
- Add service worker for offline canvas editing

### 10.2 Testing Strategy

**Unit Tests:**

- `ContextAssemblyService.test.ts` - Token budget calculations
- `TodoService.test.ts` - CRUD operations
- `SynapseOrchestratorService.test.ts` - Agent coordination logic

**Integration Tests:**

- Canvas WebSocket sync
- Cross-user chat with AI invocation
- Mode switching with context preservation

**E2E Tests (Playwright):**

- Complete user journey: Join project → Open canvas → Collaborate → Invoke AI → Switch to plan mode

---

## Implementation Checklist

### Database & Backend

- [ ] Create new migration with all tables
- [ ] Add RLS policies for new tables
- [ ] Update existing tables (conversations, messages)
- [ ] Create database functions for context assembly
- [ ] Test migrations on staging environment

### WebSocket Server

- [ ] Set up Node.js + Socket.IO server
- [ ] Implement canvas room logic
- [ ] Add authentication via Supabase
- [ ] Deploy to Railway
- [ ] Configure CORS and environment variables

### Canvas Implementation

- [ ] Install Konva.js (`npm install konva react-konva`)
- [ ] Create InfiniteCanvas component
- [ ] Implement canvas tools (draw, select, move)
- [ ] Add real-time sync via WebSocket
- [ ] Implement element locking
- [ ] Add collaborator cursors

### Chat Modes

- [ ] Create mode selector UI
- [ ] Implement AgentMode component
- [ ] Implement PlanMode component
- [ ] Implement GeneralChatMode component
- [ ] Add mode switching logic
- [ ] Test context preservation across modes

### Todo System

- [ ] Create TodoService
- [ ] Implement AI-driven todo creation
- [ ] Add TodoList UI component
- [ ] Enable agent autonomous todo management
- [ ] Add token estimation per todo

### Context Assembly

- [ ] Implement token budget system
- [ ] Add hierarchical message retrieval
- [ ] Create conversation summarization service
- [ ] Implement adaptive knowledge retrieval
- [ ] Test context optimization

### Team Chat

- [ ] Create team chat rooms table
- [ ] Implement TeamChatService
- [ ] Add team chat UI components
- [ ] Integrate @mention AI agent feature
- [ ] Set up Supabase Realtime subscriptions

### Synapse Conductor

- [ ] Create SynapseOrchestratorService
- [ ] Implement conductor pattern
- [ ] Add query decomposition logic
- [ ] Implement response synthesis
- [ ] Test multi-agent coordination

### Synapse Monitoring

- [ ] Create SynapseMonitoringService
- [ ] Set up passive event monitoring
- [ ] Implement conflict detection
- [ ] Add on-demand analysis
- [ ] Create monitoring events UI

### UI/UX

- [ ] Redesign main layout
- [ ] Add presence indicators
- [ ] Create Synapse insights panel
- [ ] Add real-time notifications
- [ ] Implement responsive design

### Testing & QA

- [ ] Write unit tests for services
- [ ] Create integration tests
- [ ] Set up E2E tests
- [ ] Perform load testing on WebSocket server
- [ ] Test cross-browser compatibility

---

## Key Files Reference

### New Files to Create:

- `supabase/migrations/add_collaborative_features.sql`
- `websocket-server/src/index.ts`
- `websocket-server/src/rooms/canvasRoom.ts`
- `src/services/CanvasWebSocketService.ts`
- `src/services/ChatModeService.ts`
- `src/services/TodoService.ts`
- `src/services/ConversationSummarizationService.ts`
- `src/services/TeamChatService.ts`
- `src/services/SynapseOrchestratorService.ts`
- `src/services/SynapseMonitoringService.ts`
- `src/components/canvas/InfiniteCanvas.tsx`
- `src/components/chat/ChatModeSelector.tsx`
- `src/components/chat/PlanMode.tsx`
- `src/components/teamchat/TeamChatRoom.tsx`
- `src/components/synapse/SynapseInsightsPanel.tsx`

### Files to Update:

- `src/services/ContextAssemblyService.ts` - Add token budget + hierarchical context
- `src/components/chat/ChatInterface.tsx` - Add mode switching
- `src/App.tsx` - New collaborative layout
- `src/types/database.ts` - Add new table types

---

## Success Metrics

- **Canvas Sync Latency**: < 100ms for element updates
- **Context Assembly**: < 2s for full context with 8K tokens
- **AI Response Time**: < 3s for simple queries, < 10s for orchestrated
- **WebSocket Uptime**: > 99.5%
- **Todo Accuracy**: AI creates relevant todos > 80% of time
- **Synapse Detection**: Identifies conflicts with > 75% accuracy

---

## Deployment Strategy

1. **Week 1-2**: Database + WebSocket server (staging)
2. **Week 3-4**: Canvas + Chat modes (feature branch)
3. **Week 5**: Team chat + Synapse conductor (beta testing)
4. **Week 6**: Monitoring + UI polish
5. **Week 7**: Production deployment with gradual rollout

---

**This plan transforms Brain Sync into a world-class collaborative AI platform matching Cursor IDE's sophistication while adding unique multi-user collaboration features.**

### To-dos

- [ ] Create and apply database migration for collaborative features (team chat, todos, context snapshots, presence, orchestration)
- [ ] Set up Node.js + Socket.IO WebSocket server for canvas collaboration and deploy to Railway
- [ ] Implement infinite canvas with Konva.js including real-time sync, element locking, and collaborator cursors
- [ ] Build chat mode system (Agent, Plan, Chat modes) with mode switching and context preservation
- [ ] Implement ephemeral todo system with AI autonomous management and token estimation
- [ ] Enhance ContextAssemblyService with token budgets, hierarchical messages, and conversation summarization
- [ ] Build cross-user team chat with AI agent @mention invocation and Supabase Realtime
- [ ] Implement Synapse conductor pattern for multi-agent orchestration with query decomposition
- [ ] Build Synapse smart hybrid monitoring (passive real-time + on-demand analysis) with conflict detection
- [ ] Redesign main layout with collaborative features, presence indicators, and Synapse insights panel
- [ ] Write tests (unit, integration, E2E), optimize performance, and prepare for production deployment