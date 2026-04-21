const { app } = require('@azure/functions');
const { BlobServiceClient } = require('@azure/storage-blob');
const { CosmosClient } = require('@azure/cosmos');

const storageConnection = process.env.STORAGE_CONNECTION_STRING;
const cosmosConnection = process.env.COSMOS_CONNECTION_STRING;

const blobServiceClient = BlobServiceClient.fromConnectionString(storageConnection);
const containerClient = blobServiceClient.getContainerClient("eventmedia");

const cosmosClient = new CosmosClient(cosmosConnection);
const database = cosmosClient.database("eventdb");
const container = database.container("events");

app.http('uploadMedia', {
    methods: ['POST'],
    authLevel: 'anonymous',
    handler: async (request, context) => {
        try {
            const body = await request.json();
            const { ownerId, eventId, fileName, fileContent } = body;

            if (!ownerId || !eventId || !fileName || !fileContent) {
                return {
                    status: 400,
                    body: "ownerId, eventId, fileName and fileContent are required"
                };
            }

            const buffer = Buffer.from(fileContent, 'base64');

            const blobName = `${ownerId}/${eventId}/${fileName}`;
            const blockBlobClient = containerClient.getBlockBlobClient(blobName);

            await blockBlobClient.uploadData(buffer);

            const mediaRecord = {
                id: Date.now().toString(),
                ownerId: ownerId,
                eventId: eventId,
                fileName: fileName,
                blobPath: blobName,
                uploadedAt: new Date().toISOString()
            };

            await container.items.create(mediaRecord);

            return {
                status: 200,
                jsonBody: mediaRecord
            };

        } catch (error) {
            context.log(error);
            return {
                status: 500,
                body: "Error uploading media"
            };
        }
    }
});