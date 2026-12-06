$ErrorActionPreference = 'Stop'
$projDir = Split-Path -Parent $PSScriptRoot
$bomPath = Join-Path $projDir 'BOM_JLCPCB.csv'
$cachePath = Join-Path $PSScriptRoot 'pcb_footprints_cache.json'

$bomLines = Get-Content -Path $bomPath | Select-Object -Skip 1
$lcscIds = New-Object System.Collections.Generic.List[string]
foreach ($line in $bomLines) {
  if ($line -match '^"([^"]*)","([^"]*)","([^"]*)","([^"]*)",(\d+)$') {
    $id = $Matches[4]
    if (-not $lcscIds.Contains($id)) { $lcscIds.Add($id) }
  }
}

$cache = @{}
if (Test-Path $cachePath) {
  $raw = [System.IO.File]::ReadAllText($cachePath)
  $parsed = $raw | ConvertFrom-Json
  foreach ($prop in $parsed.PSObject.Properties) {
    $cache[$prop.Name] = $prop.Value
  }
}

$fetched = 0
foreach ($id in $lcscIds) {
  if ($cache.ContainsKey($id) -and $cache[$id].shapes -and $cache[$id].shapes.Count -gt 0) {
    continue
  }
  Start-Sleep -Milliseconds 850
  $url = "https://lceda.cn/api/products/$id/components?version=6.4.19.5"
  $d = Invoke-RestMethod -Uri $url -TimeoutSec 15
  if (-not $d.success -or -not $d.result -or -not $d.result.packageDetail) {
    throw "Failed to fetch packageDetail for $id"
  }
  $r = $d.result
  $pd = $r.packageDetail.dataStr
  $cache[$id] = [PSCustomObject]@{
    lcsc    = $id
    title   = $r.title
    uuid    = $r.uuid
    puuid   = $r.dataStr.head.puuid
    package = $r.dataStr.head.c_para.package
    uuid_3d = $pd.head.uuid_3d
    originX = [double]$pd.head.x
    originY = [double]$pd.head.y
    BBox    = $pd.BBox
    shapes  = $pd.shape
  }
  $fetched++
  Write-Output "OK $id | $($r.title) | pkg=$($r.dataStr.head.c_para.package) | shapes=$($pd.shape.Count)"
}

$jsonOut = $cache | ConvertTo-Json -Depth 10
[System.IO.File]::WriteAllText($cachePath, $jsonOut, [System.Text.UTF8Encoding]::new($false))
Write-Output "Cached total: $($cache.Count)/$($lcscIds.Count) (newly fetched: $fetched)"
