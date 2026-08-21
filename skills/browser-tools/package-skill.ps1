param(
	[string]$OutputPath = (Join-Path $PSScriptRoot "browser-tools-skill.zip")
)

$stagingRoot = Join-Path ([System.IO.Path]::GetTempPath()) ("browser-tools-" + [guid]::NewGuid())
$skillRoot = Join-Path $stagingRoot "browser-tools"

try {
	New-Item -ItemType Directory -Path $skillRoot, (Join-Path $skillRoot "evals"), (Join-Path $skillRoot "lib"), (Join-Path $skillRoot "test") -Force | Out-Null
	$files = @(
		"SKILL.md", "package.json", "package-lock.json", "package-skill.ps1",
		"browser-start.js", "browser-research.js", "browser-nav.js", "browser-tabs.js",
		"browser-page.js", "browser-action.js",
		"browser-eval.js", "browser-pick.js", "browser-screenshot.js", "browser-cookies.js"
	)
	Copy-Item ($files | ForEach-Object { Join-Path $PSScriptRoot $_ }) -Destination $skillRoot
	Copy-Item (Join-Path $PSScriptRoot "lib\*.js") -Destination (Join-Path $skillRoot "lib")
	Copy-Item (Join-Path $PSScriptRoot "evals\evals.json") -Destination (Join-Path $skillRoot "evals")
	Copy-Item (Join-Path $PSScriptRoot "test\*.test.js") -Destination (Join-Path $skillRoot "test")
	New-Item -ItemType Directory -Path (Split-Path -Parent ([System.IO.Path]::GetFullPath($OutputPath))) -Force | Out-Null
	if (Test-Path -LiteralPath $OutputPath) { Remove-Item -LiteralPath $OutputPath -Force }
	Compress-Archive -Path $skillRoot -DestinationPath $OutputPath -CompressionLevel Optimal
	Write-Output ([System.IO.Path]::GetFullPath($OutputPath))
} finally {
	if (Test-Path -LiteralPath $stagingRoot) { Remove-Item -LiteralPath $stagingRoot -Recurse -Force }
}
