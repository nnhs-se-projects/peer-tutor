// MongoDB connection helper.
// Reuses a single MongoClient across hot reloads in development so we don't
// exhaust connections, and creates a fresh client per instance in production.
import { MongoClient } from 'mongodb';

if (!process.env.MONGODB_URI) {
  throw new Error('Missing environment variable: "MONGODB_URI"');
}

const uri = process.env.MONGODB_URI;
const options = {};

let client: MongoClient;

if (process.env.NODE_ENV === 'development') {
  // In development, use a global variable so the client is preserved across
  // module reloads caused by HMR (Hot Module Replacement).
  const globalWithMongo = global as typeof globalThis & {
    _mongoClient?: MongoClient;
  };

  if (!globalWithMongo._mongoClient) {
    globalWithMongo._mongoClient = new MongoClient(uri, options);
  }
  client = globalWithMongo._mongoClient;
} else {
  // In production, it's best to not use a global variable.
  client = new MongoClient(uri, options);
}

// Export the client. Callers can `await client.connect()` (safe to call
// repeatedly) and then `client.db()` to reach the database named in the URI.
export default client;
