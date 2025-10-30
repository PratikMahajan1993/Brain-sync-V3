# Clear Database Script - Clean Slate
# This PowerShell script will execute the SQL cleanup script

Write-Host "🧹 Starting database cleanup..." -ForegroundColor Yellow

# Your Supabase credentials
$supabaseUrl = "https://sawgfyqiibabenishnve.supabase.co"
$supabaseKey = "your-service-role-key"  # Replace with your actual service role key

# SQL script content
$sqlScript = @"
-- Clear Database Script - Clean Slate
SET session_replication_role = replica;

-- Delete in order to respect foreign key constraints
DELETE FROM knowledge_chunks;
DELETE FROM knowledge_files;
DELETE FROM ai_specialists;
DELETE FROM project_members;
DELETE FROM project_settings;
DELETE FROM projects;
DELETE FROM project_bootstrap_sessions;
DELETE FROM bootstrap_session_errors;

SET session_replication_role = DEFAULT;

-- Verify tables are empty
SELECT 'knowledge_chunks' as table_name, COUNT(*) as count FROM knowledge_chunks
UNION ALL
SELECT 'knowledge_files', COUNT(*) FROM knowledge_files
UNION ALL
SELECT 'ai_specialists', COUNT(*) FROM ai_specialists
UNION ALL
SELECT 'project_members', COUNT(*) FROM project_members
UNION ALL
SELECT 'project_settings', COUNT(*) FROM project_settings
UNION ALL
SELECT 'projects', COUNT(*) FROM projects
UNION ALL
SELECT 'project_bootstrap_sessions', COUNT(*) FROM project_bootstrap_sessions
UNION ALL
SELECT 'bootstrap_session_errors', COUNT(*) FROM bootstrap_session_errors;
"@

try {
  # Execute the SQL script using curl
  $headers = @{
    "Content-Type"  = "application/json"
    "Authorization" = "Bearer $supabaseKey"
    "apikey"        = $supabaseKey
  }

  $body = @{
    query = $sqlScript
  } | ConvertTo-Json

  $response = Invoke-RestMethod -Uri "$supabaseUrl/rest/v1/rpc/exec_sql" -Method Post -Headers $headers -Body $body

  Write-Host "✅ Database cleanup completed successfully!" -ForegroundColor Green
  Write-Host "All project data has been removed. You now have a clean slate." -ForegroundColor Green

  # Display the verification results
  Write-Host "`n📊 Verification Results:" -ForegroundColor Cyan
  $response | ForEach-Object {
    Write-Host "$($_.table_name): $($_.count) records" -ForegroundColor White
  }

}
catch {
  Write-Host "❌ Error during database cleanup: $($_.Exception.Message)" -ForegroundColor Red
  Write-Host "Please check your Supabase credentials and try again." -ForegroundColor Red
}

Write-Host "`nPress any key to continue..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")

