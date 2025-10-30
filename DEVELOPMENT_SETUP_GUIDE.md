# Brain Sync - Development Setup Guide

This guide will walk you through setting up your development environment for the Brain Sync collaborative AI brainstorming platform.

## Prerequisites Checklist

Before starting, ensure you have the following installed:

- [ ] **Node.js** (v18 or higher) - [Download here](https://nodejs.org/)
- [ ] **Rust** (latest stable) - [Install here](https://rustup.rs/)
- [ ] **Git** - [Download here](https://git-scm.com/)
- [ ] **Visual Studio Code** or **Cursor IDE** - [Download here](https://cursor.sh/)
- [ ] **Supabase Account** - [Sign up here](https://supabase.com/)

## Step 1: Install Required Software

### 1.1 Install Node.js
1. Go to [nodejs.org](https://nodejs.org/)
2. Download the LTS version (v18 or higher)
3. Run the installer and follow the setup wizard
4. Verify installation by opening a terminal and running:
   ```bash
   node --version
   npm --version
   ```

### 1.2 Install Rust
1. Go to [rustup.rs](https://rustup.rs/)
2. Download and run the installer
3. Follow the installation prompts
4. Restart your terminal
5. Verify installation:
   ```bash
   rustc --version
   cargo --version
   ```

### 1.3 Install Git (if not already installed)
1. Go to [git-scm.com](https://git-scm.com/)
2. Download and install Git for Windows
3. Verify installation:
   ```bash
   git --version
   ```

## Step 2: Set Up Supabase Project

### 2.1 Create Supabase Account
1. Go to [supabase.com](https://supabase.com/)
2. Click "Start your project"
3. Sign up with GitHub, Google, or email
4. Verify your email if required

### 2.2 Create New Project
1. Click "New Project"
2. Choose your organization (or create one)
3. Fill in project details:
   - **Name**: `brain-sync`
   - **Database Password**: Generate a strong password (save this!)
   - **Region**: Choose closest to your location
4. Click "Create new project"
5. Wait for the project to be created (2-3 minutes)

### 2.3 Get Project Credentials
1. Go to **Settings** → **API**
2. Copy the following values (you'll need them later):
   - **Project URL** (looks like: `https://your-project-id.supabase.co`)
   - **anon public** key (starts with `eyJ...`)
   - **service_role** key (starts with `eyJ...`)

### 2.4 Set Up Database Schema
1. Go to **SQL Editor** in your Supabase dashboard
2. Click "New Query"
3. Copy the entire contents of `supabase-setup.sql` from this project
4. Paste it into the SQL editor
5. Click "Run" to execute the script
6. Verify all tables were created by checking the **Table Editor**

### 2.5 Configure API Keys
1. Go to **Settings** → **API** → **Project API keys**
2. Click "Generate new key" under **Secrets**
3. Name it `GEMINI_API_KEY`
4. You'll add your actual Gemini API key here later

## Step 3: Get Gemini API Key

### 3.1 Create Google AI Studio Account
1. Go to [aistudio.google.com](https://aistudio.google.com/)
2. Sign in with your Google account
3. Accept the terms of service

### 3.2 Generate API Key
1. Click "Get API key" in the left sidebar
2. Click "Create API key"
3. Choose "Create API key in new project" or select existing project
4. Copy the generated API key (starts with `AI...`)
5. **Important**: Save this key securely - you won't be able to see it again!

### 3.3 Add API Key to Supabase
1. Go back to your Supabase project
2. Navigate to **Settings** → **API** → **Project API keys**
3. Find the `GEMINI_API_KEY` secret you created earlier
4. Click the edit icon and paste your Gemini API key
5. Click "Save"

## Step 4: Set Up Development Environment

### 4.1 Clone/Download Project
If you haven't already:
1. Download or clone this project to your local machine
2. Navigate to the project directory in your terminal:
   ```bash
   cd "C:\Users\asus\OneDrive\Documents\Cursor Apps\Brain Sync"
   ```

### 4.2 Run Setup Script
**For Windows (PowerShell):**
1. Open PowerShell as Administrator
2. Navigate to the project directory
3. Run the setup script:
   ```powershell
   .\setup-dev-environment.ps1
   ```

**For Mac/Linux:**
1. Open terminal
2. Navigate to the project directory
3. Make the script executable and run it:
   ```bash
   chmod +x setup-dev-environment.sh
   ./setup-dev-environment.sh
   ```

### 4.3 Manual Setup (if script fails)
If the automated script doesn't work, run these commands manually:

```bash
# Install Tauri CLI globally
npm install -g @tauri-apps/cli

# Install Supabase CLI globally
npm install -g supabase

# Install project dependencies
npm install

# Install Rust dependencies
cd src-tauri
cargo build
cd ..
```

## Step 5: Configure Environment Variables

### 5.1 Create Environment File
1. In your project root, create a file called `.env.local`
2. Add the following content (replace with your actual values):

```env
# Supabase Configuration
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key_here

# Gemini API Key (for development - will be stored in Supabase in production)
VITE_GEMINI_API_KEY=your_gemini_api_key_here

# Development Settings
VITE_APP_ENV=development
VITE_DEBUG=true
```

### 5.2 Get Your Values
- **VITE_SUPABASE_URL**: From Step 2.3 (your project URL)
- **VITE_SUPABASE_ANON_KEY**: From Step 2.3 (your anon public key)
- **VITE_GEMINI_API_KEY**: From Step 3.2 (your Gemini API key)

## Step 6: Verify Installation

### 6.1 Test TypeScript Compilation
```bash
npm run type-check
```
Should complete without errors.

### 6.2 Test Rust Compilation
```bash
cd src-tauri
cargo check
cd ..
```
Should complete without errors.

### 6.3 Test Development Server
```bash
npm run tauri:dev
```
This should:
1. Start the Vite development server
2. Compile the Rust backend
3. Open the Tauri application window

If successful, you should see the Brain Sync app window open!

## Step 7: Install Recommended Extensions

### 7.1 For Cursor IDE
The project includes `.vscode/extensions.json` with recommended extensions. Cursor should prompt you to install them automatically.

### 7.2 Manual Installation (if needed)
Install these extensions in Cursor/VS Code:
- Rust Analyzer
- Tauri
- Tailwind CSS IntelliSense
- Prettier
- ESLint
- TypeScript Importer
- GitLens

## Step 8: Configure Git (if not already done)

### 8.1 Set Git Identity
```bash
git config --global user.name "Your Name"
git config --global user.email "your.email@example.com"
```

### 8.2 Initialize Git Repository (if needed)
```bash
git init
git add .
git commit -m "Initial commit: Brain Sync project setup"
```

## Troubleshooting

### Common Issues and Solutions

#### Issue: "Node.js not found"
**Solution**: Make sure Node.js is installed and added to your PATH. Restart your terminal after installation.

#### Issue: "Rust not found"
**Solution**: After installing Rust, restart your terminal or run `source ~/.cargo/env` (Mac/Linux) or restart your terminal (Windows).

#### Issue: "Tauri CLI not found"
**Solution**: Install globally with `npm install -g @tauri-apps/cli`

#### Issue: "Permission denied" (Windows)
**Solution**: Run PowerShell as Administrator

#### Issue: "Port 1420 already in use"
**Solution**: Kill the process using port 1420 or change the port in `vite.config.ts`

#### Issue: "Supabase connection failed"
**Solution**:
1. Check your `.env.local` file has correct values
2. Verify your Supabase project is active
3. Check that the database schema was created successfully

#### Issue: "Gemini API key invalid"
**Solution**:
1. Verify the API key is correct
2. Check that the key is active in Google AI Studio
3. Ensure you have API access enabled

## Next Steps

Once you've completed all steps successfully:

1. ✅ **Environment is ready** - You can start developing!
2. 🚀 **Run the app** - Use `npm run tauri:dev` to start development
3. 📚 **Read the code** - Explore the project structure
4. 🛠️ **Start coding** - Begin implementing features according to the plan

## Getting Help

If you encounter issues:

1. **Check the logs** - Look at terminal output for error messages
2. **Verify prerequisites** - Make sure all software is installed correctly
3. **Check environment variables** - Ensure `.env.local` has correct values
4. **Restart everything** - Sometimes a fresh start helps
5. **Ask for help** - Reach out if you're stuck!

## Development Commands Reference

```bash
# Start development server
npm run tauri:dev

# Build for production
npm run tauri:build

# Run tests
npm run test

# Lint code
npm run lint

# Format code
npm run format

# Type check
npm run type-check
```

---

**🎉 Congratulations!** Your Brain Sync development environment is now ready. You can start building the collaborative AI brainstorming platform!
