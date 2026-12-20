param([ValidateSet('ihp_dev','ihp_test','ihp_restore')]$Database='ihp_dev')
$env:PGHOST='127.0.0.1'
$env:PGDATABASE=$Database
if ($env:IHP_LOCAL_DIR) {
  $env:PGPORT='55484'
  $env:PGUSER=$Database
  $env:PGPASSWORD=(Get-Content -LiteralPath (Join-Path $env:IHP_LOCAL_DIR "$Database.key") -Raw).Trim()
}
