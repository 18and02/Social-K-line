import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, float, json } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * 聊天记录分析表
 * 存储每次上传的聊天记录分析任务
 */
export const analyses = mysqlTable("analyses", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  chatPartnerName: varchar("chatPartnerName", { length: 100 }),
  fileUrl: text("fileUrl").notNull(),
  fileKey: varchar("fileKey", { length: 255 }).notNull(),
  fileName: varchar("fileName", { length: 255 }).notNull(),
  fileSize: int("fileSize").notNull(),
  status: mysqlEnum("status", ["pending", "processing", "completed", "failed"]).default("pending").notNull(),
  errorMessage: text("errorMessage"),
  progress: int("progress").default(0), // 0-100
  progressMessage: varchar("progressMessage", { length: 255 }),
  analysisMode: mysqlEnum("analysisMode", ["fast", "full"]).default("fast").notNull(),
  totalMessages: int("totalMessages").default(0),
  startDate: timestamp("startDate"),
  endDate: timestamp("endDate"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Analysis = typeof analyses.$inferSelect;
export type InsertAnalysis = typeof analyses.$inferInsert;

/**
 * 消息数据表
 * 存储解析后的每条聊天消息
 */
export const messages = mysqlTable("messages", {
  id: int("id").autoincrement().primaryKey(),
  analysisId: int("analysisId").notNull(),
  sender: varchar("sender", { length: 100 }).notNull(),
  content: text("content").notNull(),
  timestamp: timestamp("timestamp").notNull(),
  messageLength: int("messageLength").notNull(),
  sentiment: float("sentiment"),
  affection: float("affection"),
  emotionalValue: float("emotionalValue"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Message = typeof messages.$inferSelect;
export type InsertMessage = typeof messages.$inferInsert;

/**
 * 分析结果表
 * 存储整体分析结果和统计数据
 */
export const analysisResults = mysqlTable("analysisResults", {
  id: int("id").autoincrement().primaryKey(),
  analysisId: int("analysisId").notNull().unique(),
  overallAffection: float("overallAffection"),
  userInvestment: float("userInvestment"),
  partnerInvestment: float("partnerInvestment"),
  userEmotionalValue: float("userEmotionalValue"),
  partnerEmotionalValue: float("partnerEmotionalValue"),
  profitLossRatio: float("profitLossRatio"),
  userMessageCount: int("userMessageCount").default(0),
  partnerMessageCount: int("partnerMessageCount").default(0),
  userAvgResponseTime: float("userAvgResponseTime"),
  partnerAvgResponseTime: float("partnerAvgResponseTime"),
  userInitiativeCount: int("userInitiativeCount").default(0),
  partnerInitiativeCount: int("partnerInitiativeCount").default(0),
  // 新增行为层指标
  interactionIntensity: float("interactionIntensity"), // 互动强度指数 0-1
  reciprocityBalance: float("reciprocityBalance"), // 互惠平衡度 0-1
  responseEngagement: float("responseEngagement"), // 响应积极度 0-1
  conversationDepth: float("conversationDepth"), // 对话深度指数 0-1
  rhythmSync: float("rhythmSync"), // 对话节奏同步度 0-1
  // 新增语义层指标
  positivityRatio: float("positivityRatio"), // 情感正负比
  // 新增综合层指标
  relationshipHealth: float("relationshipHealth"), // 关系健康指数 0-1
  improvedProfitLoss: float("improvedProfitLoss"), // 改进版盈亏比 0-1
  trendData: json("trendData"), // 关系趋势数据（移动平均线、阶段判断等）
  aiAdvice: text("aiAdvice"),
  klineData: json("klineData"),
  statisticsData: json("statisticsData"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type AnalysisResult = typeof analysisResults.$inferSelect;
export type InsertAnalysisResult = typeof analysisResults.$inferInsert;

/**
 * 特殊事件表
 * 标注重要对话、情绪转折点等特殊事件
 */
export const specialEvents = mysqlTable("specialEvents", {
  id: int("id").autoincrement().primaryKey(),
  analysisId: int("analysisId").notNull(),
  eventType: mysqlEnum("eventType", [
    "important_conversation",
    "emotional_turning_point",
    "long_silence",
    "high_affection",
    "low_affection",
    "conflict",
    "reconciliation"
  ]).notNull(),
  eventDate: timestamp("eventDate").notNull(),
  description: text("description"),
  relatedMessageIds: json("relatedMessageIds"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type SpecialEvent = typeof specialEvents.$inferSelect;
export type InsertSpecialEvent = typeof specialEvents.$inferInsert;

/**
 * 分享记录表
 * 存储分析结果的分享链接和统计信息
 */
export const shares = mysqlTable("shares", {
  id: int("id").autoincrement().primaryKey(),
  analysisId: int("analysisId").notNull(),
  shareToken: varchar("shareToken", { length: 64 }).notNull().unique(),
  expiresAt: timestamp("expiresAt").notNull(),
  viewCount: int("viewCount").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Share = typeof shares.$inferSelect;
export type InsertShare = typeof shares.$inferInsert;
