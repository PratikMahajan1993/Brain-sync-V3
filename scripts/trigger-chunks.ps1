# PowerShell script to trigger chunk generation for knowledge files
# Usage: .\scripts\trigger-chunks.ps1

Write-Host "🚀 Triggering chunk generation for knowledge files..." -ForegroundColor Green
Write-Host ""

# Supabase configuration
$supabaseUrl = "https://sawgfyqiibabenishnve.supabase.co"
$supabaseKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNhd2dmeXFpaWJhYmVuaXNobnZlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA2MTk0MzEsImV4cCI6MjA3NjE5NTQzMX0.9yFKcdcth4-Lx3jEmt5IOVVA5QJj14JmVKaJmRKaBRA"

# Function to call Supabase API
function Invoke-SupabaseFunction {
  param (
    [string]$FunctionName,
    [object]$Body
  )

  try {
    $response = Invoke-RestMethod -Uri "$supabaseUrl/functions/v1/$FunctionName" `
      -Method Post `
      -Headers @{
      "Authorization" = "Bearer $supabaseKey"
      "Content-Type"  = "application/json"
    } `
      -Body ($Body | ConvertTo-Json -Depth 10)

    return $response
  }
  catch {
    Write-Host "Error calling $FunctionName : $_" -ForegroundColor Red
    return $null
  }
}

# Get knowledge files (manual IDs for now)
$fileIds = @(
  "7d76af7c-55a8-458f-be00-65826d726a82",  # Project Charter
  "3ea4b2be-ece7-482f-8eb3-fc611c9a835e",  # Agile Development
  "b2b770af-17e6-4e2d-8008-352efc7bbb14",  # UI/UX Design
  "a732a861-5654-4a42-afe6-572b6a48411b",  # AI/ML Model
  "de8849ef-6205-4567-94ce-08bff85c04db",  # Manufacturing Workflow
  "8fa37afe-587b-43a5-bd86-f9b214fa0562"   # AI-ERP Architecture
)

Write-Host "Found $($fileIds.Length) files to process" -ForegroundColor Cyan
Write-Host ""

foreach ($fileId in $fileIds) {
  Write-Host "Processing file: $fileId" -ForegroundColor Yellow

  $body = @{
    knowledgeFileId = $fileId
    forceRegenerate = $false
  }

  $result = Invoke-SupabaseFunction -FunctionName "generate-chunks-stream" -Body $body

  if ($result) {
    Write-Host "✅ Started chunk generation for $fileId" -ForegroundColor Green
  }
  else {
    Write-Host "❌ Failed to start chunk generation for $fileId" -ForegroundColor Red
  }

  Write-Host ""

  # Small delay to avoid rate limits
  Start-Sleep -Seconds 2
}

Write-Host "✨ Done! Check the Supabase dashboard for progress." -ForegroundColor Green


