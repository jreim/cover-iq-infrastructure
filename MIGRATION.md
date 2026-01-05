# Migration Guide: Supabase to AWS

## Phase 1: Infrastructure Setup ✅

The CDK infrastructure is ready to deploy with:
- S3 + CloudFront for frontend
- RDS PostgreSQL for database
- Cognito for authentication
- Lambda + API Gateway for backend
- S3 for file storage

## Phase 2: Database Migration

### 1. Export Supabase Data
```bash
# Install Supabase CLI
npm install -g supabase

# Login and export schema
supabase login
supabase db dump --schema-only > schema.sql
supabase db dump --data-only > data.sql
```

### 2. Import to RDS
```bash
# Get RDS connection details from CDK outputs
psql -h <RDS_ENDPOINT> -U postgres -d coveriq < schema.sql
psql -h <RDS_ENDPOINT> -U postgres -d coveriq < data.sql
```

## Phase 3: Function Migration

### Priority Order:
1. **Authentication functions** (critical)
2. **Payment functions** (Stripe webhooks)
3. **AI/ML functions** (core features)
4. **Notification functions** (user experience)
5. **Utility functions** (nice-to-have)

### Migration Steps per Function:
1. Copy code from `supabase/functions/[name]/index.ts`
2. Paste into `lambda-functions/[name]/index.ts`
3. Update imports (Supabase → AWS SDK)
4. Update database queries (Supabase client → pg)
5. Test locally
6. Deploy with CDK

## Phase 4: Frontend Updates

### Environment Variables (.env):
```bash
# Replace Supabase config
VITE_AWS_REGION=us-east-1
VITE_USER_POOL_ID=<from CDK output>
VITE_USER_POOL_CLIENT_ID=<from CDK output>
VITE_API_URL=<from CDK output>
VITE_STORAGE_BUCKET=<from CDK output>
```

### Code Changes:
1. Replace `@supabase/supabase-js` with AWS SDK
2. Update authentication to use Cognito
3. Update API calls to use API Gateway endpoints
4. Update file uploads to use S3 directly

## Phase 5: Deployment

### Frontend Deployment:
```bash
# Build React app
npm run build

# Upload to S3
aws s3 sync dist/ s3://<WEBSITE_BUCKET_NAME>

# Invalidate CloudFront
aws cloudfront create-invalidation --distribution-id <DISTRIBUTION_ID> --paths "/*"
```

## Rollback Plan

Keep Supabase running during migration:
1. Deploy AWS infrastructure
2. Migrate functions one by one
3. Test each function thoroughly
4. Switch DNS when confident
5. Decommission Supabase after 30 days

## Cost Comparison

**Supabase Pro**: ~$25/month + usage
**AWS Setup**: ~$45/month + usage

The AWS setup provides more control and scalability.