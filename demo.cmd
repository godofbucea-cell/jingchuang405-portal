@echo off
cd /d "%~dp0"
node demo.js
if errorlevel 1 pause
