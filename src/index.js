// Require the framework and instantiate it
const fastify = require('fastify')({ logger: true })
const apiPlugin=require('./routes/api/apiRoutes');

const serverConfig=require('./config/serverConfig')

const app=require('./app');
const connectToDB = require('./config/db.config');

fastify.register(app);//automatically takes fastify as a parameter
//fastify.register(apiPlugin)

//Declare a route
fastify.get('/', function handler (request, reply) {
  reply.send({ hello: 'world' })
})

// Run the server!
async function start() {
  await connectToDB();
  await fastify.listen({ port: Number(serverConfig.PORT), host: '0.0.0.0' });
}

start().catch((err) => {
  fastify.log.error(err);
  process.exit(1);
});
