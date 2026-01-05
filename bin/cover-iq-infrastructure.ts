#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { CoverIqStack } from '../lib/cover-iq-stack';

const app = new cdk.App();

// Development environment
new CoverIqStack(app, 'CoverIqDev', {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION || 'us-east-2',
  },
  stage: 'dev'
});

// Production environment
new CoverIqStack(app, 'CoverIqProd', {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION || 'us-east-2',
  },
  stage: 'prod'
});