import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as rds from 'aws-cdk-lib/aws-rds';
import * as s3 from 'aws-cdk-lib/aws-s3';
import { Construct } from 'constructs';

interface LambdaFunctionsProps {
  api: apigateway.RestApi;
  database: rds.DatabaseInstance;
  storageBucket: s3.Bucket;
  sharedLayer: lambda.LayerVersion;
  stage: string;
}

export class LambdaFunctions extends Construct {
  constructor(scope: Construct, id: string, props: LambdaFunctionsProps) {
    super(scope, id);

    const { api, database, storageBucket, sharedLayer, stage } = props;

    // Common Lambda execution role
    const lambdaRole = new iam.Role(this, 'LambdaExecutionRole', {
      assumedBy: new iam.ServicePrincipal('lambda.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('service-role/AWSLambdaVPCAccessExecutionRole'),
      ],
      inlinePolicies: {
        DatabaseAccess: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              effect: iam.Effect.ALLOW,
              actions: ['rds-db:connect'],
              resources: [database.instanceArn],
            }),
          ],
        }),
        S3Access: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              effect: iam.Effect.ALLOW,
              actions: ['s3:GetObject', 's3:PutObject', 's3:DeleteObject'],
              resources: [`${storageBucket.bucketArn}/*`],
            }),
          ],
        }),
      },
    });

    // Common environment variables
    const commonEnv = {
      DB_HOST: database.instanceEndpoint.hostname,
      DB_PORT: database.instanceEndpoint.port.toString(),
      DB_NAME: 'coveriq',
      STORAGE_BUCKET: storageBucket.bucketName,
      STAGE: stage,
    };

    // AI/ML Functions
    this.createFunction('ai-pool-analysis', api, lambdaRole, sharedLayer, commonEnv);
    this.createFunction('ai-pool-detection', api, lambdaRole, sharedLayer, commonEnv);
    this.createFunction('ai-pool-trace', api, lambdaRole, sharedLayer, commonEnv);
    this.createFunction('ai-shape-correction', api, lambdaRole, sharedLayer, commonEnv);
    this.createFunction('sam2-pool-detection', api, lambdaRole, sharedLayer, commonEnv);
    this.createFunction('analyze-pool-drawing', api, lambdaRole, sharedLayer, commonEnv);
    this.createFunction('ab-measurement-suggestions', api, lambdaRole, sharedLayer, commonEnv);

    // Payment Functions
    this.createFunction('create-checkout-session', api, lambdaRole, sharedLayer, commonEnv);
    this.createFunction('create-payment-plan', api, lambdaRole, sharedLayer, commonEnv);
    this.createFunction('create-measurement-payment', api, lambdaRole, sharedLayer, commonEnv);
    this.createFunction('create-self-measure-checkout', api, lambdaRole, sharedLayer, commonEnv);
    this.createFunction('customer-portal', api, lambdaRole, sharedLayer, commonEnv);
    this.createFunction('stripe-webhook', api, lambdaRole, sharedLayer, commonEnv);
    this.createFunction('handle-payment-plan-webhook', api, lambdaRole, sharedLayer, commonEnv);

    // Notification Functions
    this.createFunction('send-job-notification', api, lambdaRole, sharedLayer, commonEnv);
    this.createFunction('send-quote-email', api, lambdaRole, sharedLayer, commonEnv);
    this.createFunction('send-approval-notification', api, lambdaRole, sharedLayer, commonEnv);
    this.createFunction('send-rejection-notification', api, lambdaRole, sharedLayer, commonEnv);
    this.createFunction('send-dealer-invite', api, lambdaRole, sharedLayer, commonEnv);
    this.createFunction('send-new-user-notification', api, lambdaRole, sharedLayer, commonEnv);
    this.createFunction('send-password-reset', api, lambdaRole, sharedLayer, commonEnv);

    // Utility Functions
    this.createFunction('address-autocomplete', api, lambdaRole, sharedLayer, commonEnv);
    this.createFunction('validate-measurements', api, lambdaRole, sharedLayer, commonEnv);
    this.createFunction('transcribe-measurement', api, lambdaRole, sharedLayer, commonEnv);
    this.createFunction('elevenlabs-speak', api, lambdaRole, sharedLayer, commonEnv);
    this.createFunction('scan-ab-sheet', api, lambdaRole, sharedLayer, commonEnv);
    this.createFunction('realtime-measurement', api, lambdaRole, sharedLayer, commonEnv);
  }

  private createFunction(
    name: string,
    api: apigateway.RestApi,
    role: iam.Role,
    layer: lambda.LayerVersion,
    env: Record<string, string>
  ) {
    const func = new lambda.Function(this, `${name}Function`, {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset(`lambda-functions/${name}`),
      role,
      layers: [layer],
      environment: env,
      timeout: cdk.Duration.seconds(30),
    });

    // Create API Gateway integration
    const resource = api.root.addResource(name);
    resource.addMethod('POST', new apigateway.LambdaIntegration(func));
    resource.addMethod('GET', new apigateway.LambdaIntegration(func));

    return func;
  }
}