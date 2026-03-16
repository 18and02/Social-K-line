import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { storagePut } from "./storage";
import { 
  createAnalysis, 
  getAnalysisByUserId, 
  getAnalysisById,
  updateAnalysisStatus,
  updateAnalysisMetadata,
  updateAnalysisProgress,
  createMessages,
  getMessagesByAnalysisId,
  createAnalysisResult,
  getAnalysisResultByAnalysisId,
  createSpecialEvents,
  getSpecialEventsByAnalysisId,
  deleteAnalysis,
  createShare,
  getShareByToken,
  incrementShareViewCount,
} from "./db";
import { parseChatRecord, validateChatFile } from "./chatParser";
import { 
  analyzeMessagesBatch,
  calculateInvestment,
  calculateResponseTimes,
  calculateInitiativeCounts,
  generateKlineData,
  detectSpecialEvents,
  generateAdvice,
  generateEventSummary,
} from "./analysisEngine";
import { calculateAllMetrics, type MessageData } from "./metricsEngine";
import { TRPCError } from "@trpc/server";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  analysis: router({
    // 上传聊天记录文件
    uploadChatFile: protectedProcedure
      .input(z.object({
        fileName: z.string(),
        fileSize: z.number(),
        fileContent: z.string(),
        title: z.string().optional(),
        analysisMode: z.enum(["fast", "full"]).default("fast"),
      }))
      .mutation(async ({ ctx, input }) => {
        // 验证文件
        const validation = validateChatFile(input.fileName, input.fileSize);
        if (!validation.valid) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: validation.error,
          });
        }

        // 上传文件到S3
        const fileKey = `chat-records/${ctx.user.id}/${Date.now()}-${input.fileName}`;
        const { url: fileUrl } = await storagePut(
          fileKey,
          Buffer.from(input.fileContent, 'utf-8'),
          'text/plain'
        );

        // 创建分析记录
        const analysisId = await createAnalysis({
          userId: ctx.user.id,
          title: input.title || `聊天记录分析 - ${new Date().toLocaleDateString()}`,
          fileUrl,
          fileKey,
          fileName: input.fileName,
          fileSize: input.fileSize,
          status: "pending",
          analysisMode: input.analysisMode,
        });

        // 异步处理分析
        processAnalysis(analysisId, input.fileContent, input.fileName, ctx.user.name || "我", input.analysisMode).catch(err => {
          console.error(`分析处理失败 (ID: ${analysisId}):`, err);
          updateAnalysisStatus(analysisId, "failed", err.message).catch(console.error);
        });

        return { analysisId, status: "pending" };
      }),

    // 获取用户的所有分析记录（包含分析结果）
    list: protectedProcedure.query(async ({ ctx }) => {
      const analyses = await getAnalysisByUserId(ctx.user.id);
      
      // 为每个分析记录附加分析结果
      const analysesWithResults = await Promise.all(
        analyses.map(async (analysis) => {
          const result = await getAnalysisResultByAnalysisId(analysis.id);
          return {
            ...analysis,
            result: result || null,
          };
        })
      );
      
      return analysesWithResults;
    }),

    // 获取单个分析详情
    getDetail: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ ctx, input }) => {
        const analysis = await getAnalysisById(input.id);
        
        if (!analysis || analysis.userId !== ctx.user.id) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "分析记录不存在",
          });
        }

        const result = await getAnalysisResultByAnalysisId(input.id);
        const events = await getSpecialEventsByAnalysisId(input.id);

        return {
          analysis,
          result,
          events,
        };
      }),

    // 删除分析记录
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        await deleteAnalysis(input.id, ctx.user.id);
        return { success: true };
      }),

    // 获取特殊事件的对话摘要
    getEventSummary: protectedProcedure
      .input(z.object({ 
        analysisId: z.number(),
        eventId: z.number(),
      }))
      .query(async ({ ctx, input }) => {
        const analysis = await getAnalysisById(input.analysisId);
        
        if (!analysis || analysis.userId !== ctx.user.id) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "分析记录不存在",
          });
        }

        const events = await getSpecialEventsByAnalysisId(input.analysisId);
        const event = events.find(e => e.id === input.eventId);
        
        if (!event) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "事件不存在",
          });
        }

        // 获取所有消息
        const allMessages = await getMessagesByAnalysisId(input.analysisId);
        
        // 获取事件相关的消息
        const relatedMessageIds = event.relatedMessageIds as number[];
        const relatedMessages = allMessages.filter(m => 
          relatedMessageIds.includes(m.id)
        );

        // 获取事件时间点前后各5条消息作为上下文
        const eventTime = new Date(event.eventDate).getTime();
        const contextMessages = allMessages
          .filter(m => {
            const msgTime = new Date(m.timestamp).getTime();
            const timeDiff = Math.abs(msgTime - eventTime);
            return timeDiff < 24 * 60 * 60 * 1000; // 24小时内
          })
          .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
          .slice(0, 10); // 最多10条

        // 使用LLM生成对话摘要
        const summary = await generateEventSummary(
          {
            eventType: event.eventType,
            eventDate: event.eventDate,
            description: event.description || "未知事件",
          },
          relatedMessages,
          contextMessages
        );

        return {
          event,
          summary,
          messages: contextMessages.map(m => ({
            id: m.id,
            sender: m.sender,
            content: m.content,
            timestamp: m.timestamp,
          })),
        };
      }),

    // 生成分享链接
    createShare: protectedProcedure
      .input(z.object({ analysisId: z.number() }))
      .mutation(async ({ input, ctx }) => {
        const analysis = await getAnalysisById(input.analysisId);
        if (!analysis || analysis.userId !== ctx.user.id) {
          throw new TRPCError({ code: "NOT_FOUND", message: "分析记录不存在或无权访问" });
        }
        if (analysis.status !== "completed") {
          throw new TRPCError({ code: "BAD_REQUEST", message: "只有已完成的分析才能分享" });
        }

        // 生成随机token
        const shareToken = crypto.randomUUID();
        // 24小时后过期
        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

        const shareId = await createShare({
          analysisId: input.analysisId,
          shareToken,
          expiresAt,
        });

        // 获取当前域名
        const origin = ctx.req?.headers?.origin || `https://${ctx.req?.headers?.host || 'localhost:3000'}`;
        
        return {
          shareToken,
          shareUrl: `${origin}/share/${shareToken}`,
          expiresAt,
        };
      }),

    // 获取分享的分析结果（公开API）
    getSharedAnalysis: publicProcedure
      .input(z.object({ shareToken: z.string() }))
      .query(async ({ input }) => {
        const share = await getShareByToken(input.shareToken);
        if (!share) {
          throw new TRPCError({ code: "NOT_FOUND", message: "分享链接不存在" });
        }
        if (new Date() > share.expiresAt) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "分享链接已过期" });
        }

        // 增加查看次数
        await incrementShareViewCount(share.id);
        
        // 重新获取share以得到最新的viewCount
        const updatedShare = await getShareByToken(input.shareToken);

        // 获取分析结果
        const analysis = await getAnalysisById(share.analysisId);
        const result = await getAnalysisResultByAnalysisId(share.analysisId);

        if (!analysis || !result) {
          throw new TRPCError({ code: "NOT_FOUND", message: "分析结果不存在" });
        }

        // 从 result.klineData 获取 K 线数据
        const klineData = (result.klineData as any[]) || [];

        // 计算整体情绪价值（所有天数评分的平均值）
        let emotionalValue = 0;
        if (klineData.length > 0) {
          const totalScore = klineData.reduce((sum: number, d: any) => sum + (d.emotionalValue || 0), 0);
          emotionalValue = totalScore / klineData.length;
        }

        return {
          analysis: {
            title: analysis.title,
            chatPartnerName: analysis.chatPartnerName,
            totalMessages: analysis.totalMessages,
            startDate: analysis.startDate,
            endDate: analysis.endDate,
            createdAt: analysis.createdAt,
          },
          result: {
            ...result,
            emotionalValue,
          },
          klineData,
          viewCount: updatedShare?.viewCount || share.viewCount,
        };
      }),
  }),
});

export type AppRouter = typeof appRouter;

/**
 * 异步处理分析流程
 */
async function processAnalysis(
  analysisId: number,
  fileContent: string,
  fileName: string,
  userName: string,
  analysisMode: "fast" | "full" = "fast"
) {
  try {
    await updateAnalysisStatus(analysisId, "processing");
    await updateAnalysisProgress(analysisId, 0, "开始分析...");

    // 1. 解析聊天记录
    await updateAnalysisProgress(analysisId, 10, "正在解析聊天记录...");
    const parseResult = parseChatRecord(fileContent, fileName);
    
    // 智能识别用户身份：查找名为"我"的参与者，如果没有则使用传入的userName
    const detectedUserName = parseResult.participants.find(p => p === "我") || userName;
    
    // 确定聊天对象名称
    const chatPartnerName = parseResult.participants.find(p => p !== detectedUserName) || parseResult.participants[0] || "对方";
    
    await updateAnalysisMetadata(analysisId, {
      totalMessages: parseResult.messages.length,
      startDate: parseResult.startDate,
      endDate: parseResult.endDate,
      chatPartnerName,
    });

    // 2. 保存消息到数据库
    const messageRecords = parseResult.messages.map(msg => ({
      analysisId,
      sender: msg.sender,
      content: msg.content,
      timestamp: msg.timestamp,
      messageLength: msg.messageLength,
    }));
    
    await createMessages(messageRecords);
    await updateAnalysisProgress(analysisId, 20, "消息保存完成，准备分析...");

    // 3. 获取保存后的消息（带ID）
    const savedMessages = await getMessagesByAnalysisId(analysisId);

    // 4. 批量情感分析
    const messagesToAnalyze = savedMessages.map(m => ({
      id: m.id,
      content: m.content,
      sender: m.sender,
    }));

    // 对于大文件，启用采样分析
    await updateAnalysisProgress(analysisId, 30, "正在进行情感分析...");
    const useSampling = analysisMode === "fast" || messagesToAnalyze.length > 500;
    const maxSamples = analysisMode === "fast" ? 500 : 2000;
    const sentimentResults = await analyzeMessagesBatch(
      messagesToAnalyze,
      50, // batchSize
      useSampling, // 启用采样
      maxSamples,
      // 进度回调
      async (current, total, message) => {
        const progress = 30 + Math.floor((current / total) * 40); // 30%-70%
        await updateAnalysisProgress(analysisId, progress, message);
      }
    );
    await updateAnalysisProgress(analysisId, 60, "情感分析完成，计算指标...");

    // 5. 更新消息的情感分析结果
    // 注意：这里为了简化，直接在内存中更新，实际应该批量更新数据库
    const messagesWithAnalysis = savedMessages.map(msg => {
      const analysis = sentimentResults.get(msg.id);
      return {
        ...msg,
        sentiment: analysis?.sentiment,
        affection: analysis?.affection,
        emotionalValue: analysis?.emotionalValue,
      };
    });

    // 6. 计算各项指标
    const investment = calculateInvestment(
      messagesWithAnalysis.map(m => ({
        sender: m.sender,
        messageLength: m.messageLength,
        timestamp: m.timestamp,
      })),
      detectedUserName
    );

    const responseTimes = calculateResponseTimes(
      messagesWithAnalysis.map(m => ({
        sender: m.sender,
        timestamp: m.timestamp,
      })),
      detectedUserName
    );

    const initiativeCounts = calculateInitiativeCounts(
      messagesWithAnalysis.map(m => ({
        sender: m.sender,
        timestamp: m.timestamp,
      })),
      detectedUserName
    );

    // 7. 生成K线数据
    const klineData = generateKlineData(messagesWithAnalysis, detectedUserName);

    // 8. 计算整体指标
    const userMessages = messagesWithAnalysis.filter(m => m.sender === detectedUserName);
    const partnerMessages = messagesWithAnalysis.filter(m => m.sender !== detectedUserName);

    // 整体好感度 = 对方对我的好感度（只计算对方发出的消息）
    const partnerMessagesWithAffection = partnerMessages.filter(m => m.affection !== undefined && m.affection !== null);
    const overallAffection = partnerMessagesWithAffection.length > 0
      ? partnerMessagesWithAffection.reduce((sum, m) => sum + m.affection!, 0) / partnerMessagesWithAffection.length
      : 0.5;

    // 整体情绪价值 = 所有天数的情绪价值评分（+1/0/-1）的平均值
    // 范围：-1到+1之间的小数
    // +1表示对方付出更多，-1表示我付出更多，0表示平衡
    const overallEmotionalValue = klineData.length > 0
      ? klineData.reduce((sum, day) => sum + day.userEmotionalValue, 0) / klineData.length
      : 0;
    
    // 为了兼容前端代码，保留两个字段，但存储相同的值
    const userEmotionalValue = overallEmotionalValue;
    const partnerEmotionalValue = overallEmotionalValue;

    // 情感投入产出比 = 对方的总情感贡献 / 我的总情感贡献
    // 总情感贡献 = 情绪价值 × 投入成本（质量 × 数量）
    // 如果比值 > 1，说明对方的情感贡献 > 我的情感贡献，关系盈利
    // 如果比值 < 1，说明对方的情感贡献 < 我的情感贡献，关系亏损
    const partnerContribution = partnerEmotionalValue * investment.partnerInvestment;
    const userContribution = userEmotionalValue * investment.userInvestment;
    const profitLossRatio = userContribution > 0
      ? partnerContribution / userContribution
      : 1;

    // 8.5 计算新指标体系
    await updateAnalysisProgress(analysisId, 65, "计算行为指标...");
    const metricsMessages: MessageData[] = messagesWithAnalysis.map(m => ({
      id: m.id,
      sender: m.sender,
      timestamp: m.timestamp,
      messageLength: m.messageLength,
      content: m.content,
      sentiment: m.sentiment,
      affection: m.affection,
      emotionalValue: m.emotionalValue,
    }));

    const allMetrics = calculateAllMetrics(
      metricsMessages,
      detectedUserName,
      parseResult.startDate,
      parseResult.endDate,
      klineData.map(d => ({ date: d.date, close: d.close }))
    );

    // 9. 检测特殊事件
    await updateAnalysisProgress(analysisId, 70, "检测特殊事件...");
    const detectedEvents = detectSpecialEvents(
      messagesWithAnalysis.map(m => ({
        id: m.id,
        timestamp: m.timestamp,
        affection: m.affection,
        sentiment: m.sentiment,
      }))
    );

    // 10. 生成AI建议
    await updateAnalysisProgress(analysisId, 80, "生成AI交际建议...");
    const aiAdvice = await generateAdvice({
      overallAffection,
      profitLossRatio,
      userInvestment: investment.userInvestment,
      partnerInvestment: investment.partnerInvestment,
      userInitiativeCount: initiativeCounts.userInitiativeCount,
      partnerInitiativeCount: initiativeCounts.partnerInitiativeCount,
      specialEvents: detectedEvents,
      // 新增指标
      interactionIntensity: allMetrics.behavior.interactionIntensity,
      reciprocityBalance: allMetrics.behavior.reciprocityBalance,
      responseEngagement: allMetrics.behavior.responseEngagement,
      conversationDepth: allMetrics.behavior.conversationDepth,
      rhythmSync: allMetrics.behavior.rhythmSync,
      positivityRatio: allMetrics.semantic.positivityRatio,
      relationshipHealth: allMetrics.composite.relationshipHealth,
      improvedProfitLoss: allMetrics.composite.improvedProfitLoss,
      trendStage: allMetrics.composite.trendData.stage,
      trendDescription: allMetrics.composite.trendData.stageDescription,
    });

    // 11. 保存分析结果
    await updateAnalysisProgress(analysisId, 90, "保存分析结果...");
    await createAnalysisResult({
      analysisId,
      overallAffection,
      userInvestment: investment.userInvestment,
      partnerInvestment: investment.partnerInvestment,
      userEmotionalValue,
      partnerEmotionalValue,
      profitLossRatio,
      userMessageCount: userMessages.length,
      partnerMessageCount: partnerMessages.length,
      userAvgResponseTime: responseTimes.userAvgResponseTime,
      partnerAvgResponseTime: responseTimes.partnerAvgResponseTime,
      userInitiativeCount: initiativeCounts.userInitiativeCount,
      partnerInitiativeCount: initiativeCounts.partnerInitiativeCount,
      // 新增行为层指标
      interactionIntensity: allMetrics.behavior.interactionIntensity,
      reciprocityBalance: allMetrics.behavior.reciprocityBalance,
      responseEngagement: allMetrics.behavior.responseEngagement,
      conversationDepth: allMetrics.behavior.conversationDepth,
      rhythmSync: allMetrics.behavior.rhythmSync,
      // 新增语义层指标
      positivityRatio: allMetrics.semantic.positivityRatio,
      // 新增综合层指标
      relationshipHealth: allMetrics.composite.relationshipHealth,
      improvedProfitLoss: allMetrics.composite.improvedProfitLoss,
      trendData: allMetrics.composite.trendData as any,
      aiAdvice,
      klineData: klineData as any,
      statisticsData: {
        totalDays: Math.ceil((parseResult.endDate.getTime() - parseResult.startDate.getTime()) / (1000 * 60 * 60 * 24)),
        avgMessagesPerDay: parseResult.messages.length / Math.max(1, Math.ceil((parseResult.endDate.getTime() - parseResult.startDate.getTime()) / (1000 * 60 * 60 * 24))),
      } as any,
    });

    // 12. 保存特殊事件
    if (detectedEvents.length > 0) {
      await createSpecialEvents(
        detectedEvents.map(event => ({
          analysisId,
          eventType: event.eventType,
          eventDate: event.eventDate,
          description: event.description,
          relatedMessageIds: event.relatedMessageIds as any,
        }))
      );
    }

    // 13. 更新状态为完成
    await updateAnalysisProgress(analysisId, 100, "分析完成！");
    await updateAnalysisStatus(analysisId, "completed");

  } catch (error) {
    console.error(`分析处理失败 (ID: ${analysisId}):`, error);
    await updateAnalysisStatus(
      analysisId,
      "failed",
      error instanceof Error ? error.message : "未知错误"
    );
    throw error;
  }
}
