# Brain Sync Desktop App (app-v2)

This is the new desktop application with revamped UI components, built for Tauri.

## Structure

- **Separate from web app**: Completely isolated from `src/` directory
- **Shared resources**: Imports types/services from `../src/` via path aliases
- **UI-first approach**: Started with UI components only, logic will be gradually integrated

## Running

### Development
```bash
# From project root
npm run dev:v2        # Start dev server on port 1421
npm run tauri:dev     # Start Tauri desktop app (uses app-v2)
```

### Build
```bash
npm run build:v2      # Build for production
npm run preview:v2    # Preview production build
npm run tauri:build   # Build Tauri desktop app
```

### Type Checking
```bash
npm run type-check:v2
```

## Architecture

### UI Components (`src/components/ui/`)
- `Button` - Enhanced button with variants (primary, secondary, outline, ghost, danger, success)
- `Input` - Form input with label, error, helper text
- `Textarea` - Multi-line input with validation
- `Select` - Dropdown select with options
- `Label` - Accessible label component
- `Card` - Card container with header, content, footer

### Layout Components (`src/components/layouts/`)
- `Sidebar` - Navigation sidebar
- `Header` - Page header
- `Container` - Content container with max-width options
- `PageLayout` - Complete page layout wrapper

### Pages (`src/pages/`)
- `HomePage` - Landing page
- `AuthPage` - Authentication placeholder
- `ProjectsPage` - Project management placeholder
- `WorkspacePage` - Workspace features placeholder
- `BootstrapPage` - Bootstrap flow placeholder

## Sharing Resources from Web App

Import types, services, and utilities from the existing web app:

```typescript
// Import types
import type { Project } from '@shared/types/project';
import type { Agent } from '@shared/types/agent';

// Import services
import { ProjectService } from '@shared/services/project';
import { AuthService } from '@shared/services/auth';

// Import utilities
import { cn } from '@shared/utils/cn';
```

## Path Aliases

Configured in `vite.config.ts` and `tsconfig.json`:
- `@/*` → `./src/*`
- `@shared/*` → `../src/*`
- `@shared/types/*` → `../src/types/*`
- `@shared/services/*` → `../src/services/*`
- `@shared/utils/*` → `../src/utils/*`
- `@shared/hooks/*` → `../src/hooks/*`
- `@shared/stores/*` → `../src/stores/*`

## Next Steps

1. **Connect Authentication**: Wire up `AuthPage` to existing auth services
2. **Connect Projects**: Wire up `ProjectsPage` to project services
3. **Connect Workspace**: Integrate chat, knowledge files, agents
4. **Connect Bootstrap**: Integrate bootstrap flows
5. **Add State Management**: Add Zustand stores or React Context as needed

## Notes

- This app runs on port **1421** (web app uses 1420)
- Tauri automatically uses this app when running `npm run tauri:dev`
- Web app remains completely untouched and functional

