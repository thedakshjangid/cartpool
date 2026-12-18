@echo off
setlocal
cd /d "%~dp0" || goto failed
where node.exe >nul 2>&1 || goto missing
where npm.cmd >nul 2>&1 || goto missing
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 24 ? 0 : 1)" || goto missing
echo Installing locked CartPool dependencies. First launch needs internet.
call npm.cmd run setup || goto failed
set VITE_USE_MOCKS=false
echo Demo login: asha@example.test or ravi@example.test - password CartPoolDemo1!
call npm.cmd run demo || goto failed
exit /b 0
:missing
echo Install Node.js 24 LTS, then reopen this file.
pause
exit /b 1
:failed
echo Setup stopped. Check the error above. If port 5174 is busy, close the other demo first.
pause
exit /b 1
