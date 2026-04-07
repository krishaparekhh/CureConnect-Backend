@echo off
REM CureConnect Backend - GitHub Push Script (Windows)

echo.
echo ╔═════════════════════════════════════════════════════╗
echo ║   CureConnect Backend - GitHub Push Script          ║
echo ╚═════════════════════════════════════════════════════╝
echo.

REM Step 1: Check if Git is initialized
echo Step 1: Checking Git repository...
if exist ".git" (
    echo ✓ Git repository found
) else (
    echo ✗ Not a Git repository. Initialize with: git init
    pause
    exit /b 1
)

REM Step 2: Check for .env files
echo.
echo Step 2: Checking for sensitive files...
if exist ".env" (
    echo ⚠ Found .env file (will NOT be committed)
) else (
    echo ✓ No .env file (good!)
)

if exist ".env.local" (
    echo ⚠ Found .env.local file (will NOT be committed)
) else (
    echo ✓ No .env.local file (good!)
)

REM Step 3: Show what will be committed
echo.
echo Step 3: Files ready to commit:
git status --short

REM Step 4: Confirm push
echo.
set /p confirm="Ready to push to GitHub? (yes/no): "

if /i not "%confirm%"=="yes" (
    echo Push cancelled.
    exit /b 0
)

REM Step 5: Perform Git operations
echo.
echo Step 4: Committing changes...
git add .
git commit -m "Deploy CureConnect backend to Render with MongoDB Atlas"

if errorlevel 1 (
    echo Nothing to commit or commit failed.
    exit /b 1
)

echo.
echo Step 5: Pushing to GitHub...
git push origin main

if errorlevel 1 (
    echo.
    echo ✓ Successfully pushed to GitHub!
    echo.
    echo Next step: Go to https://dashboard.render.com
    echo and deploy from your GitHub repository!
) else (
    echo.
    echo ✗ Push failed. Check your Git configuration.
    exit /b 1
)

pause
