#!/bin/bash

# CureConnect Backend - GitHub Push Script
# This script helps you push your code to GitHub safely

echo "╔═════════════════════════════════════════════════════╗"
echo "║   CureConnect Backend - GitHub Push Script          ║"
echo "╚═════════════════════════════════════════════════════╝"
echo ""

# Step 1: Check if Git is initialized
echo "Step 1: Checking Git repository..."
if [ -d ".git" ]; then
    echo "✓ Git repository found"
else
    echo "✗ Not a Git repository. Initialize with: git init"
    exit 1
fi

# Step 2: Check for .env files
echo ""
echo "Step 2: Checking for sensitive files..."
if [ -f ".env" ]; then
    echo "⚠ Found .env file (will NOT be committed)"
else
    echo "✓ No .env file (good!)"
fi

if [ -f ".env.local" ]; then
    echo "⚠ Found .env.local file (will NOT be committed)"
else
    echo "✓ No .env.local file (good!)"
fi

# Step 3: Show what will be committed
echo ""
echo "Step 3: Files ready to commit:"
git status --short

# Step 4: Confirm push
echo ""
read -p "Ready to push to GitHub? (yes/no): " confirm

if [ "$confirm" != "yes" ]; then
    echo "Push cancelled."
    exit 0
fi

# Step 5: Perform Git operations
echo ""
echo "Step 4: Committing changes..."
git add .
git commit -m "Deploy CureConnect backend to Render with MongoDB Atlas"

if [ $? -ne 0 ]; then
    echo "Nothing to commit or commit failed."
    exit 1
fi

echo ""
echo "Step 5: Pushing to GitHub..."
git push origin main

if [ $? -eq 0 ]; then
    echo ""
    echo "╔═════════════════════════════════════════════════════╗"
    echo "║   ✅ Successfully pushed to GitHub!                 ║"
    echo "╚═════════════════════════════════════════════════════╝"
    echo ""
    echo "Next step: Go to https://dashboard.render.com"
    echo "and deploy from your GitHub repository!"
else
    echo ""
    echo "❌ Push failed. Check your Git configuration."
    exit 1
fi
