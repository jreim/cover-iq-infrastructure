#!/bin/bash

set -e

echo "🚀 Deploying Cover IQ Infrastructure..."

# Check if AWS CLI is configured
if ! aws sts get-caller-identity > /dev/null 2>&1; then
    echo "❌ AWS CLI not configured. Please run 'aws configure' first."
    exit 1
fi

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Build the project
echo "🔨 Building TypeScript..."
npm run build

# Install Lambda layer dependencies
echo "📦 Installing Lambda layer dependencies..."
cd lambda-layers/shared/nodejs
npm install --production
cd ../../..

# Bootstrap CDK (if not already done)
echo "🏗️  Bootstrapping CDK..."
npx cdk bootstrap

# Deploy based on environment
ENVIRONMENT=${1:-dev}

if [ "$ENVIRONMENT" = "prod" ]; then
    echo "🚀 Deploying to PRODUCTION..."
    npx cdk deploy CoverIqProd --require-approval never
else
    echo "🚀 Deploying to DEVELOPMENT..."
    npx cdk deploy CoverIqDev --require-approval never
fi

echo "✅ Deployment complete!"
echo ""
echo "📋 Next steps:"
echo "1. Update your React app environment variables with the output values"
echo "2. Migrate your Supabase data to RDS"
echo "3. Update authentication to use Cognito"
echo "4. Deploy your React app to the S3 bucket"