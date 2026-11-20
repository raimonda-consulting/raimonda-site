<#
.SYNOPSIS
  Guided one-time setup: Firebase (booking API) + Cloudflare Pages (website) + GitHub Actions secrets.

.DESCRIPTION
  Walks through README sections 1-5 interactively. Every step first checks whether it is already
  done and skips it if so, so the script is safe to re-run after a failure or to finish later.

  Run from the repo root:   npm run setup
  One part only:            npm run setup -- -Step cloudflare
  Steps: tools, firebase, ci, cloudflare, images, deploy, notify (notify is not part of "all")

.NOTES
  Needs: Node 22+, git, GitHub CLI (gh). Optional: Google Cloud SDK (gcloud), which automates
  the billing check and the CI service account; without it those two steps tell you what to click.
  Secrets you type are sent straight to GitHub / Firebase and are never written to the repo.
#>
[CmdletBinding()]
param(
  [ValidateSet('all', 'tools', 'firebase', 'ci', 'cloudflare', 'images', 'deploy', 'notify')]
  [string]$Step = 'all'
)

$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

$Region = 'europe-central2'          # Warsaw; must match firebase/functions/src/index.ts
$PagesProject = 'raimonda-site'      # must match wrangler.toml and .github/workflows/deploy.yml
$SaName = 'github-deploy'
$SaRoles = @(
  'roles/firebase.admin', 'roles/cloudfunctions.admin', 'roles/run.admin', 'roles/iam.serviceAccountUser',
  'roles/artifactregistry.admin', 'roles/secretmanager.viewer', 'roles/cloudbuild.builds.editor'
)

# ---------------------------------------------------------------- helpers
function Title($t) { Write-Host "`n=== $t ===" -ForegroundColor Cyan }
function Ok($t) { Write-Host "  [ok] $t" -ForegroundColor Green }
function Info($t) { Write-Host "  $t" }
function Warn($t) { Write-Host "  [!] $t" -ForegroundColor Yellow }
function Ask([string]$q, [string]$default = '') {
  $s = if ($default) { " [$default]" } else { '' }
  $a = Read-Host "  $q$s"
  if ([string]::IsNullOrWhiteSpace($a)) { $default } else { $a.Trim() }
}
function Confirm([string]$q, [bool]$default = $true) {
  $a = Read-Host ("  $q " + ($(if ($default) { '[Y/n]' } else { '[y/N]' })))
  if ([string]::IsNullOrWhiteSpace($a)) { return $default }
  return $a.Trim().ToLower().StartsWith('y')
}
function Pause-For([string]$what) { Read-Host "  $what, then press Enter" | Out-Null }
function Open-Url([string]$url) { Info "Opening $url"; Start-Process $url }
function Read-Secret([string]$q) {
  $ss = Read-Host "  $q" -AsSecureString
  [Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($ss)).Trim()
}
function Has($cmd) { [bool](Get-Command $cmd -ErrorAction SilentlyContinue) }

# These are deliberately *simple* functions using $args: an advanced function (with [Parameter])
# would try to bind "--no-audit"-style tokens as its own parameters.

# Run a native command; throw if it fails. Output goes to the console.
function Run {
  $exe, $rest = $args
  & $exe @rest
  if ($LASTEXITCODE) { throw "'$exe $($rest -join ' ')' failed (exit $LASTEXITCODE)" }
}
# Run a native command and return its output (stdout+stderr) without throwing.
function Capture {
  $exe, $rest = $args
  $out = & $exe @rest 2>&1 | Out-String
  [pscustomobject]@{ Ok = ($LASTEXITCODE -eq 0); Out = $out }
}

$Gh = if (Has gh) { 'gh' } elseif (Test-Path 'C:\Program Files\GitHub CLI\gh.exe') { 'C:\Program Files\GitHub CLI\gh.exe' } else { $null }
# Firebase CLI: the global install if present, else a pinned npx copy.
function Fb { if (Has firebase) { & firebase @args } else { & npx -y firebase-tools@15 @args } }
function FbCapture {
  $out = Fb @args 2>&1 | Out-String
  [pscustomobject]@{ Ok = ($LASTEXITCODE -eq 0); Out = $out }
}
function Wr { & npx wrangler @args }

# gh secret set, reading the value from a temp file (never on a command line, no trailing newline).
function Set-GhSecret([string]$name, [string]$value) {
  $tmp = New-TemporaryFile
  try {
    [IO.File]::WriteAllText($tmp, $value)
    $p = Start-Process -FilePath (Get-Command $Gh).Source -ArgumentList 'secret', 'set', $name, '--repo', $script:Repo `
      -RedirectStandardInput $tmp -NoNewWindow -Wait -PassThru
    if ($p.ExitCode) { throw "gh secret set $name failed" }
    Ok "GitHub secret $name set"
  } finally { Remove-Item $tmp -Force -ErrorAction SilentlyContinue }
}
function Get-GhSecretNames {
  $r = Capture $Gh secret list --repo $script:Repo --json name --jq '.[].name'
  if ($r.Ok) { $r.Out -split "`r?`n" | Where-Object { $_ } } else { @() }
}

function Get-ProjectId { (Get-Content firebase/.firebaserc -Raw | ConvertFrom-Json).projects.default }
function Set-ProjectId([string]$id) {
  $old = Get-ProjectId
  if ($old -eq $id) { return }
  (Get-Content firebase/.firebaserc -Raw).Replace("`"$old`"", "`"$id`"") | Set-Content firebase/.firebaserc -NoNewline
  $cfg = 'src/app/content/site.config.ts'
  (Get-Content $cfg -Raw).Replace("$Region-$old.cloudfunctions.net", "$Region-$id.cloudfunctions.net") | Set-Content $cfg -NoNewline
  Warn "Project id changed to '$id' in firebase/.firebaserc and $cfg. Commit and push those two files."
}

# ---------------------------------------------------------------- steps
function Step-Tools {
  Title '1. Tools'
  $v = (node -v) -replace '^v', ''
  if ([version]$v -lt [version]'22.0') { throw "Node $v found; Node 22+ is needed (https://nodejs.org)" }
  Ok "Node $v"
  if (-not (Has git)) { throw 'git is not installed' }
  if (-not $Gh) { throw 'GitHub CLI is not installed: winget install GitHub.cli' }
  if (-not (Capture $Gh auth status).Ok) { Info 'Signing in to GitHub...'; Run $Gh auth login }
  $script:Repo = (Capture $Gh repo view --json nameWithOwner --jq .nameWithOwner).Out.Trim()
  if (-not $script:Repo) { throw 'This folder has no GitHub remote. Push it to GitHub first.' }
  Ok "GitHub repo $script:Repo"
  if (Has gcloud) { Ok 'Google Cloud SDK found (billing check + CI key are automatic)' }
  else { Warn 'Google Cloud SDK not found: two steps will ask you to click in the console instead (winget install Google.CloudSDK).' }
  if (-not (Test-Path node_modules)) { Info 'Installing website dependencies...'; Run npm ci --no-audit --no-fund }
  if (-not (Test-Path firebase/functions/node_modules)) {
    Info 'Installing booking API dependencies...'; Run npm --prefix firebase/functions ci --no-audit --no-fund
  }
  Ok 'Dependencies installed'
}

function Ensure-Repo { if (-not $script:Repo) { Step-Tools } }

function Step-Firebase {
  Ensure-Repo
  Title '2. Firebase: booking API + Firestore'
  if ((Fb login:list | Out-String) -notmatch '@') { Info 'Signing in to Firebase (browser opens)...'; Fb login; if ($LASTEXITCODE) { throw 'firebase login failed' } }
  Ok 'Signed in to Firebase'

  # Project
  $id = Ask 'Firebase project id' (Get-ProjectId)
  $projects = (Fb projects:list --json | Out-String | ConvertFrom-Json).result
  if ($projects.projectId -contains $id) { Ok "Project $id exists" }
  else {
    if (-not (Confirm "Project '$id' doesn't exist in your account. Create it?")) { throw 'No project, stopping.' }
    Fb projects:create $id --display-name 'Raimonda Consulting'
    if ($LASTEXITCODE) { throw "Could not create '$id' (ids are global; it may be taken). Re-run and pick another id." }
    Ok "Project $id created"
  }
  Set-ProjectId $id

  # Blaze plan (Cloud Functions need billing)
  $billingUrl = "https://console.firebase.google.com/project/$id/usage/details"
  while ($true) {
    if (Has gcloud) {
      $b = (Capture gcloud billing projects describe $id '--format=value(billingEnabled)').Out.Trim()
      if ($b -eq 'True') { Ok 'Blaze plan (billing) is on'; break }
      Warn 'Billing is off. Cloud Functions need the Blaze (pay-as-you-go) plan. Expected cost ~EUR 0.'
      Open-Url $billingUrl
      Pause-For 'Click "Modify plan" -> Blaze, finish it'
    } else {
      if (Confirm 'Is the project on the Blaze plan already?' $false) { break }
      Open-Url $billingUrl
      Pause-For 'Click "Modify plan" -> Blaze, finish it'
      break
    }
  }
  Info 'Tip: set a budget alert (e.g. EUR 5) so a surprise is impossible: https://console.cloud.google.com/billing/budgets'

  # Firestore
  $dbs = FbCapture firestore:databases:list --project $id --json
  if ($dbs.Out -match '\(default\)') { Ok 'Firestore database exists' }
  else {
    Info "Creating Firestore in $Region (Warsaw). The location can't be changed later."
    Fb firestore:databases:create '(default)' --location $Region --project $id
    if ($LASTEXITCODE) { throw 'Creating Firestore failed (is Blaze on? It can take a minute to apply, then re-run).' }
    Ok 'Firestore created'
  }

  # Notification secret (empty config is fine; `-Step notify` fills it later)
  Push-Location firebase
  try {
    if (-not (Test-Path notify-config.json)) { '{}' | Set-Content notify-config.json -NoNewline }
    if ((FbCapture functions:secrets:get BOOKING_NOTIFY_CONFIG --project $id).Ok) {
      Ok 'Secret BOOKING_NOTIFY_CONFIG exists'
    } else {
      Fb functions:secrets:set BOOKING_NOTIFY_CONFIG --data-file notify-config.json --project $id --force
      if ($LASTEXITCODE) { throw 'Setting the secret failed' }
      Ok 'Secret BOOKING_NOTIFY_CONFIG created (no notification channels yet: run "npm run setup -- -Step notify")'
    }

    if (Confirm 'Deploy the booking API now? (3-5 min; the first time it asks about image cleanup: answer Yes, 1 day)') {
      Fb deploy --only functions,firestore --project $id
      if ($LASTEXITCODE) { throw 'Deploy failed. Read the error above; re-running this step is safe.' }
      Ok "Booking API live: https://$Region-$id.cloudfunctions.net/booking"
    }
  } finally { Pop-Location }
}

function Step-Ci {
  Ensure-Repo
  Title '3. GitHub Actions -> Firebase deploy key'
  if ((Get-GhSecretNames) -contains 'FIREBASE_SERVICE_ACCOUNT' -and -not (Confirm 'FIREBASE_SERVICE_ACCOUNT is already set. Replace it?' $false)) {
    Ok 'Keeping the existing key'; return
  }
  $id = Get-ProjectId
  $sa = "$SaName@$id.iam.gserviceaccount.com"
  if (-not (Has gcloud)) {
    Warn 'Without gcloud this step is manual (README section 4):'
    Info "Google Cloud console -> IAM -> Service accounts -> Create '$SaName', with roles:"
    $SaRoles | ForEach-Object { Info "  $_" }
    Info 'Then Keys -> Add key -> JSON.'
    Open-Url "https://console.cloud.google.com/iam-admin/serviceaccounts?project=$id"
    $path = Ask 'Path of the downloaded JSON key (empty = skip)'
    if ($path) { Set-GhSecret FIREBASE_SERVICE_ACCOUNT (Get-Content $path -Raw); Remove-Item $path; Ok 'Key file deleted from disk' }
    return
  }
  if (-not (Capture gcloud auth print-access-token).Ok) { Run gcloud auth login }
  if (-not (Capture gcloud iam service-accounts describe $sa --project $id).Ok) {
    Run gcloud iam service-accounts create $SaName --project $id --display-name 'GitHub Actions deploy'
  }
  Ok "Service account $sa"
  foreach ($r in $SaRoles) {
    Run gcloud projects add-iam-policy-binding $id --member "serviceAccount:$sa" --role $r --condition=None --quiet --format=none
  }
  Ok 'Roles granted'
  $key = Join-Path ([IO.Path]::GetTempPath()) "sa-$([guid]::NewGuid()).json"
  try {
    $k = Capture gcloud iam service-accounts keys create $key --iam-account $sa --project $id
    if (-not $k.Ok) {
      if ($k.Out -match 'disableServiceAccountKeyCreation') { throw 'Your Google Cloud organization forbids JSON keys (policy iam.disableServiceAccountKeyCreation). Allow it for this project, or deploy the API from this PC with "npm run deploy:api".' }
      throw $k.Out
    }
    Set-GhSecret FIREBASE_SERVICE_ACCOUNT (Get-Content $key -Raw)
  } finally { Remove-Item $key -Force -ErrorAction SilentlyContinue }
  Ok 'Key uploaded to GitHub and deleted from this PC'
}

function Step-Cloudflare {
  Ensure-Repo
  Title '4. Cloudflare Pages: the website'
  $who = (Wr whoami 2>&1 | Out-String)
  if ($who -match 'not authenticated') { Info 'Signing in to Cloudflare (browser opens)...'; Wr login; $who = (Wr whoami 2>&1 | Out-String) }
  $accounts = [regex]::Matches($who, '│\s*(.+?)\s*│\s*([0-9a-f]{32})\s*│') | ForEach-Object { [pscustomobject]@{ Name = $_.Groups[1].Value; Id = $_.Groups[2].Value } }
  if (-not $accounts) { throw "Couldn't read your Cloudflare account id from 'wrangler whoami'." }
  $acct = $accounts[0]
  if (@($accounts).Count -gt 1) {
    for ($i = 0; $i -lt $accounts.Count; $i++) { Info "  $($i + 1)) $($accounts[$i].Name)  $($accounts[$i].Id)" }
    $acct = $accounts[[int](Ask 'Which account?' '1') - 1]
  }
  $env:CLOUDFLARE_ACCOUNT_ID = $acct.Id
  Ok "Cloudflare account $($acct.Name) ($($acct.Id))"

  if ((Wr pages project list 2>&1 | Out-String) -match "\b$PagesProject\b") { Ok "Pages project $PagesProject exists" }
  else { Run npx wrangler pages project create $PagesProject --production-branch=main; Ok "Pages project $PagesProject created" }

  $names = Get-GhSecretNames
  if ($names -notcontains 'CLOUDFLARE_ACCOUNT_ID' -or (Confirm 'Update CLOUDFLARE_ACCOUNT_ID on GitHub?' $false)) {
    Set-GhSecret CLOUDFLARE_ACCOUNT_ID $acct.Id
  } else { Ok 'CLOUDFLARE_ACCOUNT_ID already set' }

  if ($names -contains 'CLOUDFLARE_API_TOKEN' -and -not (Confirm 'CLOUDFLARE_API_TOKEN is already set. Replace it?' $false)) {
    Ok 'Keeping the existing token'; return
  }
  Info 'Create an API token: "Create Token" -> "Create Custom Token"'
  Info '  Permissions: Account -> Cloudflare Pages -> Edit.   Account Resources: your account.'
  Open-Url 'https://dash.cloudflare.com/profile/api-tokens'
  while ($true) {
    $token = Read-Secret 'Paste the token (hidden)'
    # A token made under My Profile is a user token; one made under the account is an account token.
    $check = try {
      Invoke-RestMethod 'https://api.cloudflare.com/client/v4/user/tokens/verify' -Headers @{ Authorization = "Bearer $token" }
    } catch {
      try { Invoke-RestMethod "https://api.cloudflare.com/client/v4/accounts/$($acct.Id)/tokens/verify" -Headers @{ Authorization = "Bearer $token" } } catch { $null }
    }
    if ($check.success) { break }
    Warn 'Cloudflare rejected that token. Try again (copy the whole value).'
  }
  Ok 'Token is valid'
  Set-GhSecret CLOUDFLARE_API_TOKEN $token
}

function Step-Images {
  Ensure-Repo
  Title '5. Images'
  if (Test-Path public/images/hero-bg.jpg) { Ok 'Images are in public/images'; return }
  Warn 'public/images is empty: the photos are still on the old site, and the deploy refuses to run without them.'
  if (Confirm 'Run the "Import assets from old site" workflow on GitHub? (downloads them, commits to main)') {
    Run $Gh workflow run import-assets.yml --repo $script:Repo --ref main
    Ok 'Started. It commits the images and that commit triggers a deploy. Run "git pull" afterwards.'
    $script:ImportStarted = $true
  }
}

function Step-Deploy {
  Ensure-Repo
  Title '6. First deploy'
  if ($script:ImportStarted) { Ok 'The image import will trigger the deploy by itself.' }
  elseif (Confirm 'Start the Deploy workflow on main now?') {
    Run $Gh workflow run deploy.yml --repo $script:Repo --ref main
    Ok 'Started.'
  }
  Info "Watch it:   gh run watch --repo $script:Repo     (or the Actions tab)"
  Info "Live site:  https://$PagesProject.pages.dev   (then raimondaconsulting.com: README section 8)"
}

function Step-Notify {
  Title 'Booking notifications (Telegram)'
  $id = Get-ProjectId
  $file = 'firebase/notify-config.json'
  $cfg = if (Test-Path $file) { Get-Content $file -Raw | ConvertFrom-Json -AsHashtable } else { @{} }
  if (-not $cfg) { $cfg = @{} }
  Info '1. In Telegram open @BotFather -> /newbot -> copy the token.'
  Info '2. From the phone that should get bookings, send any message to the new bot.'
  $token = Read-Secret 'Bot token (hidden)'
  $me = try { Invoke-RestMethod "https://api.telegram.org/bot$token/getMe" } catch { $null }
  if (-not $me.ok) { throw 'Telegram rejected that token.' }
  Ok "Bot @$($me.result.username)"
  $chats = @()
  while (-not $chats) {
    $u = Invoke-RestMethod "https://api.telegram.org/bot$token/getUpdates"
    $chats = @($u.result | ForEach-Object { $_.message.chat } | Where-Object { $_ } | Sort-Object id -Unique)
    if (-not $chats) { Pause-For "Send a message to @$($me.result.username) in Telegram" }
  }
  $chat = $chats[0]
  if ($chats.Count -gt 1) {
    for ($i = 0; $i -lt $chats.Count; $i++) { Info "  $($i + 1)) $($chats[$i].first_name) $($chats[$i].last_name) $($chats[$i].title) ($($chats[$i].id))" }
    $chat = $chats[[int](Ask 'Who should get the bookings?' '1') - 1]
  }
  $cfg['TELEGRAM_BOT_TOKEN'] = $token
  $cfg['TELEGRAM_CHAT_ID'] = "$($chat.id)"
  if (-not $cfg['IP_SALT']) { $cfg['IP_SALT'] = [guid]::NewGuid().ToString('N') }
  $cfg | ConvertTo-Json | Set-Content $file   # git-ignored
  Ok "Saved to $file (git-ignored). Email (Resend) and SMS (Twilio) keys go in the same file: README section 2."
  Push-Location firebase
  try {
    Fb functions:secrets:set BOOKING_NOTIFY_CONFIG --data-file notify-config.json --project $id --force
    if ($LASTEXITCODE) { throw 'Setting the secret failed' }
    Info 'Redeploying the function so it picks up the new secret...'
    Fb deploy --only functions --project $id
    if ($LASTEXITCODE) { throw 'Deploy failed' }
  } finally { Pop-Location }
  Invoke-RestMethod "https://api.telegram.org/bot$token/sendMessage" -Method Post -Body @{ chat_id = $chat.id; text = 'Сайт подключён: сюда будут приходить записи на консультацию.' } | Out-Null
  Ok 'Done. A test message was sent to that chat.'
}

# ---------------------------------------------------------------- main
try {
  switch ($Step) {
    'all' { Step-Tools; Step-Firebase; Step-Ci; Step-Cloudflare; Step-Images; Step-Deploy
            Info "`nOptional next: npm run setup -- -Step notify   (Telegram booking alerts)" }
    'tools' { Step-Tools }
    'firebase' { Step-Firebase }
    'ci' { Step-Ci }
    'cloudflare' { Step-Cloudflare }
    'images' { Step-Images }
    'deploy' { Step-Deploy }
    'notify' { Step-Notify }
  }
  Write-Host "`nSetup finished." -ForegroundColor Green
} catch {
  Write-Host "`n[x] $($_.Exception.Message)" -ForegroundColor Red
  Write-Host '    Fix that, then re-run the same command: finished steps are skipped.' -ForegroundColor Red
  exit 1
}
