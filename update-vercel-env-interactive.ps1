param()

function Read-Secret {
  param([string]$prompt)
  Write-Host $prompt -NoNewline
  $secure = Read-Host -AsSecureString
  return [Runtime.InteropServices.Marshal]::PtrToStringAuto(
    [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
  )
}

# 1) Collect input interactively
$token = Read-Secret "Enter your Vercel token (input hidden): "
if (-not $token) { Write-Error "Vercel token is required."; exit 1 }

$project = Read-Host "Enter your Vercel project slug or ID (e.g. my-project)"
if (-not $project) { Write-Error "Project is required."; exit 1 }

$variableName = Read-Host "Enter environment variable name (e.g. SUPABASE_SERVICE_ROLE_KEY)"
if (-not $variableName) { Write-Error "Variable name is required."; exit 1 }

$value = Read-Secret "Enter the secret value to store (input hidden): "
if (-not $value) { Write-Error "Secret value is required."; exit 1 }

$envInput = Read-Host "Enter target environment(s) separated by comma (production,preview,development). Default: production"
if (-not $envInput) { $targets = @("production") } else {
  $targets = $envInput -split "," | ForEach-Object { $_.Trim().ToLower() } | Where-Object { $_ -in @("production","preview","development") }
  if ($targets.Count -eq 0) { Write-Error "No valid targets provided."; exit 1 }
}

$trigger = Read-Host "Trigger production deploy if production included? (y/N)"
$triggerDeploy = $false
if ($trigger -and $trigger.Trim().ToLower() -eq "y") { $triggerDeploy = $true }

# Helper for API calls
function Invoke-VercelApi {
  param($Method, $Url, $Body = $null)
  $headers = @{ "Authorization" = "Bearer $token"; "Content-Type" = "application/json" }
  try {
    if ($Body -ne $null) {
      $json = $Body | ConvertTo-Json -Depth 10
      return Invoke-RestMethod -Uri $Url -Method $Method -Headers $headers -Body $json -ErrorAction Stop
    } else {
      return Invoke-RestMethod -Uri $Url -Method $Method -Headers $headers -ErrorAction Stop
    }
  } catch {
    Write-Error "API call failed: $($_.Exception.Message)"
    return $null
  }
}

# Resolve project ID
Write-Host "Resolving project ID for '$project'..."
$proj = Invoke-VercelApi -Method GET -Url "https://api.vercel.com/v9/projects/$project"
if (-not $proj) { Write-Error "Could not resolve project. Check token permissions and project slug."; exit 1 }
$projectId = $proj.id
Write-Host "Project ID: $projectId"

# List existing env vars
Write-Host "Fetching existing environment variables..."
$existing = Invoke-VercelApi -Method GET -Url "https://api.vercel.com/v9/projects/$projectId/env"
if ($existing -eq $null) { Write-Error "Failed to list env vars."; exit 1 }

# For each target, either update matching entries or create a new one
foreach ($t in $targets) {
  Write-Host "Processing target: $t"
  $matches = @()
  foreach ($e in $existing) {
    if ($e.key -eq $variableName -and $e.target -contains $t) { $matches += $e }
  }

  if ($matches.Count -gt 0) {
    foreach ($m in $matches) {
      Write-Host "Updating existing variable (id: $($m.id)) for $t..."
      $body = @{
        key = $variableName
        value = $value
        target = @($t)
        type = "encrypted"
      }
      $resp = Invoke-VercelApi -Method PATCH -Url "https://api.vercel.com/v9/projects/$projectId/env/$($m.id)" -Body $body
      if ($resp) { Write-Host "Updated $variableName for $t." } else { Write-Error "Update failed for $t." }
    }
  } else {
    Write-Host "Creating variable $variableName for $t..."
    $body = @{
      key = $variableName
      value = $value
      target = @($t)
      type = "encrypted"
    }
    $resp = Invoke-VercelApi -Method POST -Url "https://api.vercel.com/v9/projects/$projectId/env" -Body $body
    if ($resp) { Write-Host "Created $variableName for $t." } else { Write-Error "Create failed for $t." }
  }
}

# Optionally trigger production deploy
if ($triggerDeploy -and $targets -contains "production") {
  Write-Host "Triggering production deployment..."
  try {
    $deployBody = @{
      name = $proj.name
      project = $projectId
      target = "production"
      env = @{}
    }
    $deployResp = Invoke-VercelApi -Method POST -Url "https://api.vercel.com/v13/deployments" -Body $deployBody
    if ($deployResp) {
      Write-Host "Deployment triggered. Deployment ID: $($deployResp.id)"
      if ($proj.org -and $proj.org.slug) {
        Write-Host "Monitor: https://vercel.com/$($proj.org.slug)/$($proj.name)/deployments/$($deployResp.id)"
      } else {
        Write-Host "Monitor deployment in your Vercel dashboard."
      }
    } else {
      Write-Error "Failed to trigger deployment."
    }
  } catch {
    Write-Error "Deployment trigger failed: $($_.Exception.Message)"
  }
}

Write-Host "Done."