# app-v2 Desktop Migration Plan (Production UI + State First)

## Goals
- Build complete UI scaffold and state management scaffold first.
- Reuse shared services later (migrate read-only, then mutations).
- Keep the original web app untouched; import via `@shared/*` only.

## Final Scope Based on Decisions
- Auth: email/password only (sign in/up, sign out)
- Projects: list + create/delete/rename
- Workspace: read history + send with streaming, lag-free render buffer
- Knowledge: list/detail/versions + upload/reprocess + diff viewer + batch ops
- Agents: read-only list (status + key indicator)
- Bootstrap: classic method only (from web app)
- Test Centre: hidden in prod
- Settings: theme + account usage + keyboard shortcuts editor
- Reliability: toasts + global retry banners + background tasks tray; offline reads cache + write queue
- Sidebar (prod): Home, Projects, Knowledge, Agents, Bootstrap, Settings
- Workspace replaces Brainstorm (no test components)
- Packaging: update checker + error reporting
- Flow: Bootstrap → Project creation → Workspace chat with agents
- Security UI: pre-check permissions; disable + tooltip required role

## Route Map (app-v2)
- `/` Home
- `/auth` Sign in/Sign up
- `/projects` Project list
- `/project/:id` Project dashboard
- `/workspace/:id` Workspace (chat + inspectors)
- `/knowledge` Knowledge list
- `/knowledge/file/:id` File detail + versions + diff
- `/agents` Agents (read-only)
- `/bootstrap` Classic bootstrap hub/steps
- `/settings` App settings
- `/account/usage` Usage (linked from Settings)

## UI Scaffold (Components & Pages)
- layouts: `Sidebar`, `Header` (user menu + sign out), `PageLayout`, `Container`, `SplitPane` (for workspace)
- ui: `Button`, `Input`, `Textarea`, `Select`, `Label`, `Card`, `Tabs`, `Modal`, `Dropdown`, `Avatar`, `Skeleton`, `Progress`, `ToastRoot`
- feedback: `LoadingState`, `ErrorState`, `EmptyState`, `ConfirmDialog`
- forms: `Form`, `FieldRow`, `FieldError`, `FieldHint`
- lists: `DataList`, `GridList`, `DataTable` (virtualized later)
- pages:
  - `HomePage`: quick actions + recents
  - `AuthPage`: email/password sign in/up; sign out from header
  - `ProjectsPage`: list + create/delete/rename modals
  - `ProjectDashboardPage`: summary cards + quick links
  - `WorkspacePage`: 3-pane (tree | chat | inspectors)
  - `KnowledgeListPage`: grid/list + filters + batch select
  - `KnowledgeDetailPage`: metadata + versions + diff + actions
  - `AgentsPage`: read-only specialists list
  - `BootstrapPage`: classic flow (launcher + steps)
  - `SettingsPage`: theme, shortcuts; links to usage
  - `AccountUsagePage`: token/provider stats

## State Management Scaffold (no backend mutations yet)
- Keep state local to app-v2; do not alter web app contexts.
- Stores (Zustand or hooks-only):
  - `useAuthV2` (subscribe supabase user; expose signIn, signUp, signOut)
  - `useProjectsV2` (projects[], currentProject, selectors; hooks to call shared later)
  - `useWorkspaceV2` (current conversation, messages[], composing state, suggestion rail)
  - `useKnowledgeV2` (files[], filters, selection)
  - `useAgentsV2` (agents[] read-only)
  - `useSettingsV2` (theme, shortcuts)
- Cross-cutting:
  - `useNetworkV2` (online/offline; controls write queue)
  - `useToastsV2` + global `RetryBanner`

## Streaming Render Buffer (lag-free streaming)
- Module: `services/streaming/RenderBuffer.ts`
- Input: token streams from Gemini (shared StreamingAIService/Synapse*).
- Strategy:
  - Time-sliced batching (e.g., 30–60ms) or N-token threshold (20–40) — whichever first.
  - Coalesce whitespace, collapse rapid punctuation bursts, normalize newlines.
  - Apply via `requestAnimationFrame` to avoid layout thrash; optional idle callback fallback.
  - Backpressure: pause DOM updates during heavy typing/scrolling; continue buffering.
  - Flush on stream end or visibility change.
- Output API:
  - `createRenderBuffer({ onFrame })` → returns { pushToken, finalize, cancel }
  - Consumers (chat message component) render frames; never render per-token.

## Offline Caching & Write Queue
- IndexedDB for read-through cache: projects, knowledge, agents.
- Write-ahead queue for create/update/delete; exponential backoff; persisted retries.
- UI:
  - Banner on offline/failed operations (with retry)
  - Disabled buttons with role tooltip; queued action hint

## Permission Pre-checks
- Before mutations, call shared ProjectService/Role checks or local guard rules derived from member role.
- Disable UI when lacking permission; show tooltip “Requires role: …”.

## Bootstrap (Classic)
- Implement only the classic method screens from the web app’s bootstrap flow.
- Defer Q&A/test dashboards; hide Test Centre in prod.

## Implementation Phases
1) Scaffold UI + routes + header/sidebar; add Settings + Usage
2) State stores (no backend): auth, projects, workspace, knowledge, agents, settings
3) Streaming buffer module + integrate with chat message component (stub stream)
4) Wire read-only data using shared services
5) Enable mutations in order:
   - Projects (create/delete/rename)
   - Knowledge (upload/reprocess/batch ops)
   - Chat send (with streaming buffer), then suggestions
   - Agents edits (later; read-only first)
6) Reliability layer: offline cache + write queue + retry banners
7) Bootstrap classic flow
8) Polish: a11y, virtualization, update checker, error reporting

## Acceptance Criteria
- All pages navigate without errors; sidebar matches prod set.
- Streaming messages render smoothly under load (no jank).
- Stores expose stable selectors and actions; components decoupled from services.
- Read-only data shows from shared services; mutations rolled out per phase.
- No changes under `src/` (web app) – only read via `@shared/*`.

## File Locations
- `app-v2/src/components/**`
- `app-v2/src/pages/**`
- `app-v2/src/stores/**` (new)
- `app-v2/src/services/streaming/RenderBuffer.ts` (new)

## Risks & Mitigations
- Version drift with shared services → Wrap calls in thin adapters under `app-v2/src/services/adapters/*`.
- Streaming performance → Frame-based buffer + RAF; profiling in desktop devtools.
- Offline edge cases → Explicit retry UI + audit of idempotent operations.
