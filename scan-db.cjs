require('dotenv').config();
const {DynamoDBClient} = require('@aws-sdk/client-dynamodb');
const {DynamoDBDocumentClient, ScanCommand} = require('@aws-sdk/lib-dynamodb');

const client = new DynamoDBClient({
  region: process.env.AWS_REGION,
  credentials: { accessKeyId: process.env.AWS_ACCESS_KEY_ID, secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY }
});
const doc = DynamoDBDocumentClient.from(client);

doc.send(new ScanCommand({ TableName: 'Users' }))
  .then(r => {
    console.log('Total items in Users table:', r.Count);
    r.Items.forEach(item => console.log(' -', item.id, '| type:', item.type, '| username:', item.username));
  })
  .catch(e => console.log('ERROR:', e.name, e.message));
