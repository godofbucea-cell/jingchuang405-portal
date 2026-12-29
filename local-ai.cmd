@echo off
cd /d "%~dp0"
node local-ai.js
if errorlevel 1 pause
