# Brain Sync API Key Setup Script
# This script helps you set up your Google Gemini API key

Write-Host "🧠 Brain Sync - API Key Setup" -ForegroundColor Cyan
Write-Host "=================================" -ForegroundColor Cyan
Write-Host ""

# Check if .env.local exists
if (Test-Path ".env.local") {
  Write-Host "✅ .env.local file found" -ForegroundColor Green
}
else {
  Write-Host "❌ .env.local file not found" -ForegroundColor Red
  Write-Host "Creating .env.local file..." -ForegroundColor Yellow

  # Get Supabase URL and Anon Key
  Write-Host ""
  Write-Host "Please provide your Supabase credentials:" -ForegroundColor Yellow
  $supabaseUrl = Read-Host "Supabase URL (e.g., https://your-project.supabase.co)"
  $supabaseAnonKey = Read-Host "Supabase Anon Key"

  # Create .env.local file
  $envContent = @"
# Supabase Configuration
VITE_SUPABASE_URL=$supabaseUrl
VITE_SUPABASE_ANON_KEY=$supabaseAnonKey

# AI Provider API Keys
VITE_GEMINI_API_KEY=your_gemini_api_key_here

# Development Settings
VITE_APP_ENV=development
VITE_DEBUG_MODE=true
"@

  $envContent | Out-File -FilePath ".env.local" -Encoding UTF8
  Write-Host "✅ .env.local file created" -ForegroundColor Green
}

Write-Host ""
Write-Host "🔑 Google Gemini API Key Setup" -ForegroundColor Yellow
Write-Host "===============================" -ForegroundColor Yellow
Write-Host ""
Write-Host "Your Supabase secrets are already configured with:" -ForegroundColor Green
Write-Host "- SUPABASE_URL" -ForegroundColor White
Write-Host "- SUPABASE_ANON_KEY" -ForegroundColor White
Write-Host "- GEMINI_API_KEY" -ForegroundColor White
Write-Host ""
Write-Host "The app will automatically use the GEMINI_API_KEY from Supabase secrets." -ForegroundColor Green
Write-Host "If you need to update it, go to your Supabase dashboard > Settings > API > Secrets" -ForegroundColor Yellow
Write-Host ""
Write-Host "To get your Google Gemini API key:" -ForegroundColor White
Write-Host "1. Go to https://aistudio.google.com/" -ForegroundColor White
Write-Host "2. Sign in with your Google account" -ForegroundColor White
Write-Host "3. Click 'Get API Key' in the left sidebar" -ForegroundColor White
Write-Host "4. Create a new API key" -ForegroundColor White
Write-Host "5. Copy the key and add it to Supabase secrets as 'GEMINI_API_KEY'" -ForegroundColor White
Write-Host ""

$geminiKey = Read-Host "Enter your Google Gemini API key (or press Enter to skip)"

if ($geminiKey -and $geminiKey -ne "your_gemini_api_key_here") {
  # Update .env.local with the actual API key
  $envContent = Get-Content ".env.local" -Raw
  $envContent = $envContent -replace "VITE_GEMINI_API_KEY=your_gemini_api_key_here", "VITE_GEMINI_API_KEY=$geminiKey"
  $envContent | Out-File -FilePath ".env.local" -Encoding UTF8

  Write-Host "✅ API key saved to .env.local" -ForegroundColor Green
  Write-Host ""
  Write-Host "🚀 You can now start the development server:" -ForegroundColor Green
  Write-Host "   npm run dev" -ForegroundColor White
  Write-Host ""
  Write-Host "The AI agents should now work properly!" -ForegroundColor Green
}
else {
  Write-Host "❌ No valid API key provided" -ForegroundColor Red
  Write-Host "Please run this script again with a valid API key" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "Press any key to continue..." -ForegroundColor Gray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
