require('dotenv').config();
const {DynamoDBClient} = require('@aws-sdk/client-dynamodb');
const {DynamoDBDocumentClient, PutCommand, GetCommand, QueryCommand} = require('@aws-sdk/lib-dynamodb');
const bcrypt = require('bcryptjs');

const client = new DynamoDBClient({
  region: process.env.AWS_REGION,
  credentials: { accessKeyId: process.env.AWS_ACCESS_KEY_ID, secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY }
});
const doc = DynamoDBDocumentClient.from(client);

async function test() {
  console.log('AWS_REGION:', process.env.AWS_REGION);
  console.log('AWS_KEY:', process.env.AWS_ACCESS_KEY_ID);
  console.log('TABLE:', process.env.AWS_USERS_TABLE);

  // Test PUT
  const hash = await bcrypt.hash('test123', 10);
  try {
    await doc.send(new PutCommand({
      TableName: 'Users',
      Item: { id: 'user_testuser', type: 'user', username: 'testuser', password: hash, createdAt: new Date().toISOString() }
    }));
    console.log('PUT: SUCCESS');
  } catch(e) { console.log('PUT ERROR:', e.name, e.message); }

  // Test GET
  try {
    const r = await doc.send(new GetCommand({ TableName: 'Users', Key: { id: 'user_testuser' } }));
    console.log('GET:', r.Item ? 'FOUND - ' + r.Item.username : 'NOT FOUND');
  } catch(e) { console.log('GET ERROR:', e.name, e.message); }

  // Test QUERY
  try {
    const r = await doc.send(new QueryCommand({
      TableName: 'Users',
      KeyConditionExpression: 'id = :id',
      ExpressionAttributeValues: { ':id': 'user_testuser' }
    }));
    console.log('QUERY:', r.Items?.length > 0 ? 'FOUND - ' + r.Items[0].username : 'NOT FOUND');
  } catch(e) { console.log('QUERY ERROR:', e.name, e.message); }
}

test();
