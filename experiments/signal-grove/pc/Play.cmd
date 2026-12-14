@echo off
setlocal
pushd "%~dp0" || exit /b 1
set "BEVY_ASSET_ROOT=%CD%"
cargo run --bin rainline
if errorlevel 1 pause
popd
