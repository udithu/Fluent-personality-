@echo off
cd /d "%~dp0"
set "PATH=C:\Program Files\Git\cmd;%PATH%"
echo Pushing Fluent Personality to https://github.com/udithu/Fluent-personality-.git ...
git push -u origin main
if %errorlevel% neq 0 (
  echo.
  echo If the remote repo already has an initial commit/README, trying pull + rebase then push...
  git pull origin main --allow-unrelated-histories --no-edit
  git push -u origin main
)
echo.
pause
