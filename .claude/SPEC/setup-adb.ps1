$url = "https://dl.google.com/android/repository/platform-tools-latest-windows.zip"
$output = "platform-tools.zip"
$destination = "banking-automation/server"

Write-Host "Downloading ADB..."
Invoke-WebRequest -Uri $url -OutFile $output

Write-Host "Extracting ADB..."
Expand-Archive -Path $output -DestinationPath $destination -Force

Write-Host "Cleaning up..."
Remove-Item $output

Write-Host "ADB Setup Complete."
