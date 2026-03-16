import { eq, desc, and, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { 
  InsertUser, 
  users, 
  analyses, 
  InsertAnalysis,
  messages,
  InsertMessage,
  analysisResults,
  InsertAnalysisResult,
  specialEvents,
  InsertSpecialEvent,
  shares,
  InsertShare
} from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// Analysis queries
export async function createAnalysis(data: InsertAnalysis) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(analyses).values(data);
  return result[0].insertId;
}

export async function getAnalysisByUserId(userId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(analyses).where(eq(analyses.userId, userId)).orderBy(desc(analyses.createdAt));
}

export async function getAnalysisById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(analyses).where(eq(analyses.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateAnalysisStatus(
  id: number, 
  status: "pending" | "processing" | "completed" | "failed",
  errorMessage?: string
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(analyses).set({ status, errorMessage }).where(eq(analyses.id, id));
}

export async function updateAnalysisMetadata(
  id: number,
  data: {
    totalMessages?: number;
    startDate?: Date;
    endDate?: Date;
    chatPartnerName?: string;
  }
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(analyses).set(data).where(eq(analyses.id, id));
}

export async function updateAnalysisProgress(
  id: number,
  progress: number,
  progressMessage?: string
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(analyses).set({ progress, progressMessage }).where(eq(analyses.id, id));
}

// Message queries
export async function createMessages(data: InsertMessage[]) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  if (data.length === 0) return;
  await db.insert(messages).values(data);
}

export async function getMessagesByAnalysisId(analysisId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(messages).where(eq(messages.analysisId, analysisId));
}

export async function updateMessageAnalysis(
  id: number,
  data: {
    sentiment?: number;
    affection?: number;
    emotionalValue?: number;
  }
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(messages).set(data).where(eq(messages.id, id));
}

// Analysis result queries
export async function createAnalysisResult(data: InsertAnalysisResult) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.insert(analysisResults).values(data);
}

export async function getAnalysisResultByAnalysisId(analysisId: number) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(analysisResults).where(eq(analysisResults.analysisId, analysisId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateAnalysisResult(analysisId: number, data: Partial<InsertAnalysisResult>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(analysisResults).set(data).where(eq(analysisResults.analysisId, analysisId));
}

// Special event queries
export async function createSpecialEvents(data: InsertSpecialEvent[]) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  if (data.length === 0) return;
  await db.insert(specialEvents).values(data);
}

export async function getSpecialEventsByAnalysisId(analysisId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(specialEvents).where(eq(specialEvents.analysisId, analysisId));
}

export async function deleteAnalysis(id: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Delete in order: special events, messages, analysis results, analysis
  await db.delete(specialEvents).where(eq(specialEvents.analysisId, id));
  await db.delete(messages).where(eq(messages.analysisId, id));
  await db.delete(analysisResults).where(eq(analysisResults.analysisId, id));
  await db.delete(analyses).where(and(eq(analyses.id, id), eq(analyses.userId, userId)));
}

// ==================== Shares ====================

export async function createShare(share: InsertShare): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(shares).values(share);
  return Number(result[0].insertId);
}

export async function getShareByToken(token: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.select().from(shares).where(eq(shares.shareToken, token)).limit(1);
  return result[0] || null;
}

export async function incrementShareViewCount(shareId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(shares)
    .set({ viewCount: sql`${shares.viewCount} + 1` })
    .where(eq(shares.id, shareId));
}
