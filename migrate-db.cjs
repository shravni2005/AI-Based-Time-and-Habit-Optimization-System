require('dotenv').config();
const {DynamoDBClient, CreateTableCommand, DescribeTableCommand} = require('@aws-sdk/client-dynamodb');
const {DynamoDBDocumentClient, ScanCommand, PutCommand} = require('@aws-sdk/lib-dynamodb');

const creds = { accessKeyId: process.env.AWS_ACCESS_KEY_ID, secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY };

const oldClient = DynamoDBDocumentClient.from(new DynamoDBClient({ region: 'us-east-1', credentials: creds }));
const newDDB = new DynamoDBClient({ region: 'ap-south-1', credentials: creds });
const newClient = DynamoDBDocumentClient.from(newDDB);

async function migrate() {
  // Step 1: Create table in ap-south-1
  try {
    await newDDB.send(new CreateTableCommand({
      TableName: 'Users',
      AttributeDefinitions: [{ AttributeName: 'id', AttributeType: 'S' }],
      KeySchema: [{ AttributeName: 'id', KeyType: 'HASH' }],
      BillingMode: 'PAY_PER_REQUEST'
    }));
    console.log('Table created in ap-south-1, waiting for it to be ACTIVE...');
    // Wait for table to be active
    await new Promise(r => setTimeout(r, 5000));
  } catch(e) {
    if (e.name === 'ResourceInUseException') console.log('Table already exists in ap-south-1');
    else { console.log('Create table error:', e.message); return; }
  }

  // Step 2: Scan all data from us-east-1
  const old = await oldClient.send(new ScanCommand({ TableName: 'Users' }));
  console.log('Items to migrate from us-east-1:', old.Count);

  // Step 3: Write all items to ap-south-1
  for (const item of old.Items) {
    await newClient.send(new PutCommand({ TableName: 'Users', Item: item }));
    console.log('Migrated:', item.id);
  }

  // Step 4: Verify
  const verify = await newClient.send(new ScanCommand({ TableName: 'Users' }));
  console.log('\nItems in ap-south-1 after migration:', verify.Count);
  verify.Items.forEach(i => console.log(' -', i.id, '| type:', i.type, '| username:', i.username));
}

migrate().catch(e => console.log('ERROR:', e.message));
