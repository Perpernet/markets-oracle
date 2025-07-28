# Oraicle Chat - Clean Script
# This script helps clean up build cache and dependencies

Write-Host "🧹 Starting Oraicle Chat cleanup..." -ForegroundColor Green

# Stop any running Node.js processes
Write-Host "🛑 Stopping Node.js processes..." -ForegroundColor Yellow
try {
    taskkill /f /im node.exe 2>$null
    Write-Host "✅ Node.js processes stopped" -ForegroundColor Green
} catch {
    Write-Host "ℹ️ No Node.js processes found" -ForegroundColor Blue
}

# Remove .next directory
Write-Host "🗑️ Removing .next build cache..." -ForegroundColor Yellow
if (Test-Path ".next") {
    Remove-Item -Recurse -Force .next
    Write-Host "✅ .next directory removed" -ForegroundColor Green
} else {
    Write-Host "ℹ️ .next directory not found" -ForegroundColor Blue
}

# Remove node_modules (optional)
$removeNodeModules = Read-Host "Do you want to remove node_modules and reinstall? (y/N)"
if ($removeNodeModules -eq "y" -or $removeNodeModules -eq "Y") {
    Write-Host "🗑️ Removing node_modules..." -ForegroundColor Yellow
    if (Test-Path "node_modules") {
        Remove-Item -Recurse -Force node_modules
        Write-Host "✅ node_modules removed" -ForegroundColor Green
    }
    
    Write-Host "📦 Installing dependencies..." -ForegroundColor Yellow
    npm install
    Write-Host "✅ Dependencies installed" -ForegroundColor Green
}

# Build the project
Write-Host "🔨 Building project..." -ForegroundColor Yellow
npm run build

Write-Host "🎉 Cleanup complete!" -ForegroundColor Green
Write-Host "You can now run 'npm run dev' to start the development server" -ForegroundColor Cyan 