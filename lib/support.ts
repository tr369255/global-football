import { randomBytes, randomUUID, createHash } from "node:crypto";
import { MongoClient, ObjectId, type Collection, type Db } from "mongodb";

export type SupportMessage = {
  id: string;
  sender: "customer" | "staff";
  name: string;
  body: string;
  createdAt: Date;
};

export type SupportTicket = {
  _id: ObjectId;
  customerTokenHash: string;
  name: string;
  email: string | null;
  status: "open" | "closed";
  messages: SupportMessage[];
  createdAt: Date;
  updatedAt: Date;
};

type MongoGlobals = typeof globalThis & {
  supportMongoClient?: Promise<MongoClient>;
  supportMongoIndexes?: Map<string, Promise<void>>;
};

const mongoGlobals = globalThis as MongoGlobals;

export async function getSupportTickets(): Promise<Collection<SupportTicket>> {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) throw new Error("MONGODB_URI is not configured");

  let clientPromise = mongoGlobals.supportMongoClient;
  if (!clientPromise) {
    const client = new MongoClient(uri);
    clientPromise = client.connect();
    mongoGlobals.supportMongoClient = clientPromise;
    void clientPromise.catch(() => {
      if (mongoGlobals.supportMongoClient === clientPromise) {
        delete mongoGlobals.supportMongoClient;
      }
    });
  }

  const dbName = process.env.MONGODB_DB?.trim() || "global_football";
  const db: Db = (await clientPromise).db(dbName);
  const indexes = mongoGlobals.supportMongoIndexes ??= new Map();
  let indexesPromise = indexes.get(dbName);

  if (!indexesPromise) {
    indexesPromise = Promise.all([
      db.collection("support_tickets").createIndex({ updatedAt: -1 }),
      db.collection("support_tickets").createIndex({ status: 1, updatedAt: -1 }),
    ]).then(() => undefined);
    indexes.set(dbName, indexesPromise);
    void indexesPromise.catch(() => indexes.delete(dbName));
  }

  await indexesPromise;
  return db.collection<SupportTicket>("support_tickets");
}

export function createSupportToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashSupportToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function createSupportMessage(
  sender: SupportMessage["sender"],
  name: string,
  body: string,
): SupportMessage {
  return { id: randomUUID(), sender, name, body, createdAt: new Date() };
}
