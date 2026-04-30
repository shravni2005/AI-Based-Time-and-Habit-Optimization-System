require('dotenv').config();
const {S3Client, CreateBucketCommand, PutBucketCorsCommand, HeadBucketCommand, PutObjectCommand} = require('@aws-sdk/client-s3');

const client = new S3Client({
  region: process.env.AWS_REGION,
  credentials: { accessKeyId: process.env.AWS_ACCESS_KEY_ID, secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY }
});

const BUCKET = process.env.AWS_S3_BUCKET;

async function fixS3() {
  console.log('Region:', process.env.AWS_REGION);
  console.log('Bucket:', BUCKET);

  // Step 1: Check if bucket exists
  try {
    await client.send(new HeadBucketCommand({ Bucket: BUCKET }));
    console.log('Bucket EXISTS');
  } catch(e) {
    if (e.name === 'NotFound' || e.$metadata?.httpStatusCode === 404 || e.$metadata?.httpStatusCode === 403) {
      console.log('Bucket NOT found, creating...');
      try {
        await client.send(new CreateBucketCommand({
          Bucket: BUCKET,
          CreateBucketConfiguration: { LocationConstraint: process.env.AWS_REGION }
        }));
        console.log('Bucket CREATED');
      } catch(ce) {
        console.log('Create bucket error:', ce.name, ce.message);
        return;
      }
    } else {
      console.log('HeadBucket error:', e.name, e.message);
      return;
    }
  }

  // Step 2: Set CORS
  try {
    await client.send(new PutBucketCorsCommand({
      Bucket: BUCKET,
      CORSConfiguration: {
        CORSRules: [{
          AllowedHeaders: ['*'],
          AllowedMethods: ['GET', 'PUT', 'POST', 'DELETE'],
          AllowedOrigins: ['*'],
          ExposeHeaders: []
        }]
      }
    }));
    console.log('CORS set OK');
  } catch(e) {
    console.log('CORS error:', e.name, e.message);
  }

  // Step 3: Test upload
  try {
    await client.send(new PutObjectCommand({
      Bucket: BUCKET,
      Key: 'test/hello.txt',
      Body: Buffer.from('hello'),
      ContentType: 'text/plain'
    }));
    console.log('Test upload: SUCCESS');
  } catch(e) {
    console.log('Upload error:', e.name, e.message);
  }
}

fixS3();
