# Quick Model Testing Script for Windows
# Tests key models to validate functionality

$TEST_MODELS = @(
    'deepseek-ai/DeepSeek-R1-0528',
    'meta-llama/Llama-3.3-70B-Instruct',
    'mistralai/Mistral-Large-Instruct-2411',
    'microsoft/phi-4',
    'Qwen/Qwen3-235B-A22B-FP8'
)

function Test-Model {
    param($modelId)
    
    Write-Host "🧪 Testing $modelId..." -ForegroundColor Yellow
    
    $payload = @{
        model = $modelId
        messages = @(
            @{
                role = 'user'
                content = 'Hello! Please respond with "Test successful" if you can read this.'
            }
        )
        oracleServices = @()
        serviceMode = 'models-only'
    } | ConvertTo-Json -Depth 3
    
    try {
        $response = Invoke-RestMethod -Uri 'http://localhost:3000/api/chat' -Method POST -Body $payload -ContentType 'application/json' -TimeoutSec 30
        Write-Host "✅ $modelId : Working" -ForegroundColor Green
        return $true
    }
    catch {
        Write-Host "❌ $modelId : $($_.Exception.Message)" -ForegroundColor Red
        return $false
    }
}

Write-Host "🚀 Quick Model Test`n" -ForegroundColor Cyan

$results = @()

foreach ($modelId in $TEST_MODELS) {
    $success = Test-Model -modelId $modelId
    $results += @{ modelId = $modelId; success = $success }
    
    # Small delay between tests
    Start-Sleep -Seconds 2
}

Write-Host "`n📊 Results:" -ForegroundColor Cyan
Write-Host ("=" * 40) -ForegroundColor Gray

$working = $results | Where-Object { $_.success }
$failed = $results | Where-Object { -not $_.success }

Write-Host "✅ Working: $($working.Count)/$($results.Count)" -ForegroundColor Green
foreach ($result in $working) {
    Write-Host "  • $($result.modelId)" -ForegroundColor Green
}

if ($failed.Count -gt 0) {
    Write-Host "`n❌ Failed: $($failed.Count)/$($results.Count)" -ForegroundColor Red
    foreach ($result in $failed) {
        Write-Host "  • $($result.modelId)" -ForegroundColor Red
    }
}

Write-Host "`n🎉 Quick test complete!" -ForegroundColor Cyan 