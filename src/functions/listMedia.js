const { app } = require('@azure/functions');
const { CosmosClient } = require("@azure/cosmos");

const cosmosConnection = process.env.COSMOS_CONNECTION_STRING;
const cosmosClient = new CosmosClient(cosmosConnection);
const database = cosmosClient.database("eventdb");
const container = database.container("events");

app.http('listMedia', {
    methods: ['GET'],
    authLevel: 'anonymous',
    handler: async (request, context) => {
        try {
            const ownerId = request.query.get("ownerId");
            const eventId = request.query.get("eventId");

            if (!ownerId || !eventId) {
                return {
                    status: 400,
                    body: "ownerId and eventId are required as query parameters"
                };
            }

            const querySpec = {
                query: "SELECT * FROM c WHERE c.ownerId = @ownerId AND c.eventId = @eventId",
                parameters: [
                    { name: "@ownerId", value: ownerId },
                    { name: "@eventId", value: eventId }
                ]
            };

            const { resources } = await container.items
                .query(querySpec)
                .fetchAll();

            return {
                status: 200,
                jsonBody: resources
            };

        } catch (error) {
            context.log(error);
            return {
                status: 500,
                body: "Error listing media"
            };
        }
    }
});