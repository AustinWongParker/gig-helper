@echo off
rem Test copy on http://localhost:5201 with its own data folder. Sign-in codes are written to data\dev-mail.log.
setlocal
set GIGHELPER_ENV=uat
if "%PORT%"=="" set PORT=5201
call "%~dp0scripts\run.bat"
