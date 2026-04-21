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

app.http('deleteMedia', {
    methods: ['DELETE'],
    authLevel: 'anonymous',
    handler: async (request, context) => {
        try {
            const body = await request.json();
            const { ownerId, eventId, fileName, id } = body;

            if (!ownerId || !eventId || !fileName || !id) {
                return {
                    status: 400,
                    body: "ownerId, eventId, fileName and id are required"
                };
            }

            const blobName = `${ownerId}/${eventId}/${fileName}`;
            const blockBlobClient = containerClient.getBlockBlobClient(blobName);

            await blockBlobClient.deleteIfExists();

            await container.item(id, ownerId).delete();

            return {
                status: 200,
                body: "Media deleted successfully"
            };

        } catch (error) {
            context.log(error);
            return {
                status: 500,
                body: "Error deleting media"
            };
        }
    }
});