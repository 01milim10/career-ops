#!/bin/bash

# Somethings Application Submission Script
# After recording your video and uploading your resume, run this script

# Your information
NAME="Milan Budhathoki"
EMAIL="mbudhathoki1996@gmail.com"
ROLE="React Native Engineer"
PORTFOLIO="https://milan-budhathoki.netlify.app"

# ⚠️ UPDATE THESE BEFORE RUNNING:
# 1. Replace VIDEO_URL with your actual Loom/video URL
# 2. Replace RESUME_LINK with your actual Google Drive/Dropbox link
VIDEO_URL="YOUR_LOOM_VIDEO_URL_HERE"
RESUME_LINK="YOUR_GOOGLE_DRIVE_RESUME_LINK_HERE"
GITHUB_URL=""  # Leave empty if you don't have a GitHub portfolio to share
LINKEDIN_URL="https://linkedin.com/in/milan-budhathoki-3b634519a/"
YEARS_EXPERIENCE="7"
MESSAGE="I'm excited about Somethings' mission to support teens' mental health. My React Native experience includes building cross-platform apps that improved performance by 45%. I'm eager to help build magical mobile experiences that help teens stay connected."

echo "Submitting application to Somethings..."
echo "Name: $NAME"
echo "Email: $EMAIL"
echo "Role: $ROLE"
echo "Video: $VIDEO_URL"
echo "Resume: $RESUME_LINK"
echo ""

# Create JSON payload
JSON_PAYLOAD=$(cat <<EOF
{
  "name": "$NAME",
  "email": "$EMAIL",
  "videoUrl": "$VIDEO_URL",
  "resumeLink": "$RESUME_LINK",
  "githubUrl": "$GITHUB_URL",
  "linkedinUrl": "$LINKEDIN_URL",
  "role": "$ROLE",
  "yearsOfExperience": $YEARS_EXPERIENCE,
  "message": "$MESSAGE"
}
EOF
)

# Submit to Somethings API
curl -X POST https://recruitment.somethings.com/candidates \
  -H "Content-Type: application/json" \
  -d "$JSON_PAYLOAD"

echo ""
echo "✅ Application submitted!"
echo ""
echo "Your video should cover:"
echo "1. Introduction"
echo "2. React Native experience (highlight Holiday Pasal work)"
echo "3. Why Somethings (mission-driven, helping teens)"
echo "4. What you're best at (full-stack performance optimization)"
echo "5. What you don't like (ticket-taking without ownership)"
echo "6. Career ambitions (Staff Engineer / Technical Lead)"
