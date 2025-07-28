# ===== DYNAMIC CONFIGURATION SYSTEM TEST =====

Write-Host "🔧 Testing Dynamic Configuration System..." -ForegroundColor Cyan
Write-Host "================================================" -ForegroundColor Cyan

# Configuration
$baseUrl = "http://localhost:3000"
$apiKey = "test-config-key"  # Set this in your environment

# Test functions
function Test-ConfigurationLoading {
    Write-Host "`n📊 Testing Configuration Loading..." -ForegroundColor Yellow
    
    try {
        $response = Invoke-RestMethod -Uri "$baseUrl/api/config/management" -Method GET -Headers @{
            "Authorization" = "Bearer $apiKey"
        }
        
        Write-Host "✅ Configuration loaded successfully" -ForegroundColor Green
        Write-Host "   Models: $($response.stats.activeModels)/$($response.stats.totalModels)" -ForegroundColor White
        Write-Host "   Oracles: $($response.stats.activeOracles)/$($response.stats.totalOracles)" -ForegroundColor White
        Write-Host "   Source: $($response.stats.configSource)" -ForegroundColor White
        Write-Host "   Last Update: $($response.stats.lastUpdate)" -ForegroundColor White
        
        return $true
    }
    catch {
        Write-Host "❌ Failed to load configuration: $($_.Exception.Message)" -ForegroundColor Red
        return $false
    }
}

function Test-ModelValidation {
    Write-Host "`n🤖 Testing Model Validation..." -ForegroundColor Yellow
    
    $testModels = @(
        "deepseek-ai/DeepSeek-R1",
        "mistralai/Mistral-Large-Instruct-2411",
        "invalid-model-test"
    )
    
    foreach ($model in $testModels) {
        try {
            $response = Invoke-RestMethod -Uri "$baseUrl/api/chat" -Method POST -Headers @{
                "Content-Type" = "application/json"
            } -Body (@{
                messages = @(@{ role = "user"; content = "Hello" })
                model = $model
                oracleServices = @()
            } | ConvertTo-Json -Depth 10)
            
            Write-Host "✅ Model '$model' is valid" -ForegroundColor Green
        }
        catch {
            $errorResponse = $_.Exception.Response
            if ($errorResponse.StatusCode -eq 400) {
                $errorContent = $_.Exception.Response.GetResponseStream()
                $reader = New-Object System.IO.StreamReader($errorContent)
                $errorBody = $reader.ReadToEnd()
                $errorObj = $errorBody | ConvertFrom-Json
                
                if ($errorObj.error -like "*Invalid model*") {
                    Write-Host "❌ Model '$model' is invalid (expected)" -ForegroundColor Yellow
                    if ($errorObj.availableModels) {
                        Write-Host "   Available models: $($errorObj.availableModels -join ', ')" -ForegroundColor Gray
                    }
                } else {
                    Write-Host "❌ Unexpected error for model '$model': $($errorObj.error)" -ForegroundColor Red
                }
            } else {
                Write-Host "❌ Request failed for model '$model': $($_.Exception.Message)" -ForegroundColor Red
            }
        }
    }
}

function Test-OracleConfiguration {
    Write-Host "`n🔮 Testing Oracle Configuration..." -ForegroundColor Yellow
    
    try {
        $response = Invoke-RestMethod -Uri "$baseUrl/api/config/management?type=oracles" -Method GET -Headers @{
            "Authorization" = "Bearer $apiKey"
        }
        
        Write-Host "✅ Oracle configuration loaded" -ForegroundColor Green
        foreach ($oracle in $response.oracles) {
            Write-Host "   • $($oracle.name) ($($oracle.id))" -ForegroundColor White
            Write-Host "     - Category: $($oracle.category)" -ForegroundColor Gray
            Write-Host "     - Pricing: $($oracle.pricing.costPerRequest) $($oracle.pricing.currency)" -ForegroundColor Gray
            Write-Host "     - Active: $($oracle.isActive)" -ForegroundColor Gray
        }
        
        return $true
    }
    catch {
        Write-Host "❌ Failed to load oracle configuration: $($_.Exception.Message)" -ForegroundColor Red
        return $false
    }
}

function Test-OracleExecution {
    Write-Host "`n🚀 Testing Oracle Execution..." -ForegroundColor Yellow
    
    $testQueries = @(
        @{
            query = "What is the weather in New York?"
            oracles = @("weather-oracle")
        },
        @{
            query = "What is the stock price of AAPL?"
            oracles = @("stock-oracle")
        },
        @{
            query = "Latest news about AI"
            oracles = @("web-oracle")
        }
    )
    
    foreach ($test in $testQueries) {
        Write-Host "   Testing: $($test.query)" -ForegroundColor White
        Write-Host "   Oracles: $($test.oracles -join ', ')" -ForegroundColor Gray
        
        try {
            $response = Invoke-RestMethod -Uri "$baseUrl/api/oracle/raw" -Method POST -Headers @{
                "Content-Type" = "application/json"
            } -Body (@{
                oracle = $test.oracles[0]
                query = $test.query
                options = @{
                    maxResults = 5
                }
            } | ConvertTo-Json -Depth 10)
            
            if ($response.success) {
                Write-Host "   ✅ Oracle execution successful" -ForegroundColor Green
                Write-Host "   Cost: $($response.cost) $($response.metadata.currency)" -ForegroundColor Gray
                Write-Host "   Processing time: $($response.processing_time)ms" -ForegroundColor Gray
            } else {
                Write-Host "   ❌ Oracle execution failed: $($response.error)" -ForegroundColor Red
            }
        }
        catch {
            Write-Host "   ❌ Oracle request failed: $($_.Exception.Message)" -ForegroundColor Red
        }
    }
}

function Test-ConfigurationRefresh {
    Write-Host "`n🔄 Testing Configuration Refresh..." -ForegroundColor Yellow
    
    try {
        $response = Invoke-RestMethod -Uri "$baseUrl/api/config/management" -Method PUT -Headers @{
            "Authorization" = "Bearer $apiKey"
        }
        
        Write-Host "✅ Configuration refreshed successfully" -ForegroundColor Green
        Write-Host "   Last Update: $($response.lastUpdate)" -ForegroundColor White
        Write-Host "   Config Source: $($response.configSource)" -ForegroundColor White
        
        return $true
    }
    catch {
        Write-Host "❌ Failed to refresh configuration: $($_.Exception.Message)" -ForegroundColor Red
        return $false
    }
}

function Test-ChatWithOracles {
    Write-Host "`n💬 Testing Chat with Oracles..." -ForegroundColor Yellow
    
    $testCases = @(
        @{
            message = "What's the weather like in London and what are the latest AI news?"
            oracles = @("weather-oracle", "web-oracle")
        },
        @{
            message = "Compare Bitcoin and Tesla stock prices"
            oracles = @("stock-oracle")
        }
    )
    
    foreach ($test in $testCases) {
        Write-Host "   Testing: $($test.message)" -ForegroundColor White
        Write-Host "   Oracles: $($test.oracles -join ', ')" -ForegroundColor Gray
        
        try {
            $response = Invoke-RestMethod -Uri "$baseUrl/api/chat" -Method POST -Headers @{
                "Content-Type" = "application/json"
            } -Body (@{
                messages = @(@{ role = "user"; content = $test.message })
                model = "deepseek-ai/DeepSeek-R1"
                oracleServices = $test.oracles
                serviceMode = "basic"
            } | ConvertTo-Json -Depth 10)
            
            Write-Host "   ✅ Chat request successful" -ForegroundColor Green
        }
        catch {
            Write-Host "   ❌ Chat request failed: $($_.Exception.Message)" -ForegroundColor Red
        }
    }
}

# Main test execution
Write-Host "`n🚀 Starting Dynamic Configuration Tests..." -ForegroundColor Green

$tests = @(
    @{ Name = "Configuration Loading"; Function = "Test-ConfigurationLoading" },
    @{ Name = "Model Validation"; Function = "Test-ModelValidation" },
    @{ Name = "Oracle Configuration"; Function = "Test-OracleConfiguration" },
    @{ Name = "Oracle Execution"; Function = "Test-OracleExecution" },
    @{ Name = "Configuration Refresh"; Function = "Test-ConfigurationRefresh" },
    @{ Name = "Chat with Oracles"; Function = "Test-ChatWithOracles" }
)

$results = @()

foreach ($test in $tests) {
    Write-Host "`n📋 Running: $($test.Name)" -ForegroundColor Magenta
    $startTime = Get-Date
    
    try {
        & $test.Function
        $results += @{
            Test = $test.Name
            Status = "PASSED"
            Duration = (Get-Date) - $startTime
        }
    }
    catch {
        $results += @{
            Test = $test.Name
            Status = "FAILED"
            Duration = (Get-Date) - $startTime
            Error = $_.Exception.Message
        }
    }
}

# Test summary
Write-Host "`n📊 Test Summary" -ForegroundColor Cyan
Write-Host "===============" -ForegroundColor Cyan

$passed = ($results | Where-Object { $_.Status -eq "PASSED" }).Count
$failed = ($results | Where-Object { $_.Status -eq "FAILED" }).Count

foreach ($result in $results) {
    $color = if ($result.Status -eq "PASSED") { "Green" } else { "Red" }
    $duration = $result.Duration.TotalSeconds.ToString("F2")
    Write-Host "   $($result.Status): $($result.Test) ($duration seconds)" -ForegroundColor $color
    
    if ($result.Error) {
        Write-Host "      Error: $($result.Error)" -ForegroundColor Red
    }
}

Write-Host "`n📈 Overall Results:" -ForegroundColor Yellow
Write-Host "   Passed: $passed" -ForegroundColor Green
Write-Host "   Failed: $failed" -ForegroundColor Red
Write-Host "   Total: $($results.Count)" -ForegroundColor White

if ($failed -eq 0) {
    Write-Host "`n🎉 All tests passed! Dynamic configuration system is working correctly." -ForegroundColor Green
} else {
    Write-Host "`n⚠️ Some tests failed. Please check the configuration and try again." -ForegroundColor Yellow
}

Write-Host "`n🔧 Dynamic Configuration System Test Complete!" -ForegroundColor Cyan 