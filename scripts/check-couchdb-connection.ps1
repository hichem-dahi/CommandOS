# Quick script to check CouchDB connection
# Run with: .\scripts\check-couchdb-connection.ps1

Write-Host "🔍 Checking CouchDB Connection..." -ForegroundColor Cyan
Write-Host ""

# Read .env file
$envFile = ".env"
if (Test-Path $envFile) {
    Write-Host "✅ Found .env file" -ForegroundColor Green
    $envContent = Get-Content $envFile
    
    $couchdbUrl = ($envContent | Select-String -Pattern "VITE_COUCHDB_URL=(.+)" | ForEach-Object { $_.Matches.Groups[1].Value }).Trim()
    $couchdbUser = ($envContent | Select-String -Pattern "VITE_COUCHDB_USER=(.+)" | ForEach-Object { $_.Matches.Groups[1].Value }).Trim()
    $couchdbPass = ($envContent | Select-String -Pattern "VITE_COUCHDB_PASS=(.+)" | ForEach-Object { $_.Matches.Groups[1].Value }).Trim()
    
    Write-Host "📋 Configuration:" -ForegroundColor Yellow
    Write-Host "   URL: $couchdbUrl"
    Write-Host "   User: $couchdbUser"
    Write-Host "   Pass: $(if ($couchdbPass) { '***' } else { 'NOT SET' })"
    Write-Host ""
    
    # Test connection
    Write-Host "🧪 Testing connection..." -ForegroundColor Cyan
    try {
        $response = Invoke-WebRequest -Uri $couchdbUrl -Method GET -UseBasicParsing -TimeoutSec 5
        Write-Host "✅ CouchDB is accessible!" -ForegroundColor Green
        Write-Host "   Response: $($response.Content)" -ForegroundColor Gray
        
        # Test authentication
        if ($couchdbUser -and $couchdbPass) {
            Write-Host ""
            Write-Host "🔐 Testing authentication..." -ForegroundColor Cyan
            try {
                $authUrl = "$couchdbUrl/_session"
                $body = @{
                    name = $couchdbUser
                    password = $couchdbPass
                } | ConvertTo-Json
                
                $authResponse = Invoke-WebRequest -Uri $authUrl -Method POST -Body $body -ContentType "application/json" -UseBasicParsing -TimeoutSec 5
                Write-Host "✅ Authentication successful!" -ForegroundColor Green
            } catch {
                Write-Host "❌ Authentication failed!" -ForegroundColor Red
                Write-Host "   Error: $($_.Exception.Message)" -ForegroundColor Red
                Write-Host ""
                Write-Host "💡 Solutions:" -ForegroundColor Yellow
                Write-Host "   1. Check if username/password are correct"
                Write-Host "   2. Verify credentials in CouchDB Fauxton: $couchdbUrl/_utils"
            }
        } else {
            Write-Host "⚠️  Username or password not set in .env" -ForegroundColor Yellow
        }
    } catch {
        Write-Host "❌ Cannot connect to CouchDB!" -ForegroundColor Red
        Write-Host "   Error: $($_.Exception.Message)" -ForegroundColor Red
        Write-Host ""
        Write-Host "💡 Solutions:" -ForegroundColor Yellow
        Write-Host "   1. Make sure CouchDB is running:"
        Write-Host "      - Check if CouchDB service is running"
        Write-Host "      - Or if using Docker: docker ps | grep couchdb"
        Write-Host "   2. Verify the URL is correct: $couchdbUrl"
        Write-Host "   3. Check if CORS is enabled in CouchDB"
        Write-Host "   4. Try accessing Fauxton: $couchdbUrl/_utils"
    }
} else {
    Write-Host "❌ .env file not found!" -ForegroundColor Red
    Write-Host ""
    Write-Host "💡 Create a .env file with:" -ForegroundColor Yellow
    Write-Host "   VITE_COUCHDB_URL=http://localhost:5984"
    Write-Host "   VITE_COUCHDB_USER=admin"
    Write-Host "   VITE_COUCHDB_PASS=password"
}

Write-Host ""

