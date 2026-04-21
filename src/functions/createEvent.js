const { app } = require('@azure/functions');
const { CosmosClient } = require("@azure/cosmos");

const connectionString = process.env.COSMOS_CONNECTION_STRING;
const client = new CosmosClient(connectionString);
const database = client.database("eventdb");
const container = database.container("events");

app.http('createEvent', {
    methods: ['POST'],
    authLevel: 'anonymous',
    handler: async (request, context) => {
        try {
            const body = await request.json();
            const { ownerId, eventName } = body;

            if (!ownerId || !eventName) {
                return {
                    status: 400,
                    body: "ownerId and eventName are required"
                };
            }

            const event = {
                id: Date.now().toString(),
                ownerId: ownerId,
                eventName: eventName,
                createdAt: new Date().toISOString()
            };

            await container.items.create(event);

            return {
                status: 200,
                jsonBody: event
            };
        } catch (error) {
            context.log(error);
            return {
                status: 500,
                body: "Error creating event"
            };
        }
    }
});