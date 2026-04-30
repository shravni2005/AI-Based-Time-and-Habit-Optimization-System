require('dotenv').config();
const {DynamoDBClient} = require('@aws-sdk/client-dynamodb');
const {DynamoDBDocumentClient, ScanCommand, DeleteCommand} = require('@aws-sdk/lib-dynamodb');

const client = new DynamoDBClient({
  region: process.env.AWS_REGION,
  credentials: { accessKeyId: process.env.AWS_ACCESS_KEY_ID, secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY }
});
const doc = DynamoDBDocumentClient.from(client);

async function cleanup() {
  const r = await doc.send(new ScanCommand({ TableName: 'Users' }));
  console.log('Total items before cleanup:', r.Count);

  for (const item of r.Items) {
    // Delete items that have no type (old junk entries)
    if (!item.type) {
      await doc.send(new DeleteCommand({ TableName: 'Users', Key: { id: item.id } }));
      console.log('DELETED junk item:', item.id);
    } else {
      console.log('KEPT:', item.id, '| type:', item.type);
    }
  }

  const after = await doc.send(new ScanCommand({ TableName: 'Users' }));
  console.log('\nTotal items after cleanup:', after.Count);
  after.Items.forEach(i => console.log(' -', i.id, '| type:', i.type, '| username:', i.username));
}

cleanup().catch(e => console.log('ERROR:', e.message));
