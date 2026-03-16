import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { appRouter } from "./routers";
import type { Context } from "./_core/context";
import { 
  createAnalysis, 
  createAnalysisResult,
  getAnalysisByUserId,
} from "./db";

describe("对比分析功能测试", () => {
  let testUserId: number;
  let testAnalysisIds: number[];

  beforeAll(async () => {
    // 创建测试用户ID
    testUserId = Math.floor(Math.random() * 1000000);
    testAnalysisIds = [];

    // 创建3个测试分析记录
    for (let i = 0; i < 3; i++) {
      const analysisId = await createAnalysis({
        userId: testUserId,
        title: `测试分析${i + 1}`,
        chatPartnerName: `测试对象${i + 1}`,
        fileUrl: `https://example.com/test${i + 1}.txt`,
        fileKey: `test${i + 1}.txt`,
        fileName: `test${i + 1}.txt`,
        fileSize: 1024,
        status: "completed",
        totalMessages: 100 * (i + 1),
      });

      testAnalysisIds.push(analysisId);

      // 为每个分析创建结果
      await createAnalysisResult({
        analysisId: analysisId,
        overallAffection: 0.5 + i * 0.1, // 0.5, 0.6, 0.7
        userInvestment: 0.4 + i * 0.1, // 0.4, 0.5, 0.6
        partnerInvestment: 0.6 - i * 0.1, // 0.6, 0.5, 0.4
        userEmotionalValue: 0.7,
        partnerEmotionalValue: 0.8,
        profitLossRatio: 1.0 + i * 0.2, // 1.0, 1.2, 1.4
        userMessageCount: 40 + i * 10,
        partnerMessageCount: 60 - i * 10,
        userAvgResponseTime: 300.0,
        partnerAvgResponseTime: 600.0,
        userInitiativeCount: 20,
        partnerInitiativeCount: 30,
        aiAdvice: `测试建议${i + 1}`,
        klineData: [],
        statisticsData: {},
      });
    }
  });

  afterAll(async () => {
    // 清理测试数据
    const { deleteAnalysis } = await import("./db");
    for (const id of testAnalysisIds) {
      await deleteAnalysis(id);
    }
  });

  it("应该能够获取包含分析结果的分析记录列表", async () => {
    const mockContext: Context = {
      user: { id: testUserId, openId: "test-user", name: "Test User", role: "user" },
      req: {} as any,
      res: {} as any,
    };

    const caller = appRouter.createCaller(mockContext);
    const analyses = await caller.analysis.list();

    expect(analyses).toBeDefined();
    expect(analyses.length).toBeGreaterThanOrEqual(3);

    // 验证每个分析记录都包含result字段
    const testAnalyses = analyses.filter(a => testAnalysisIds.includes(a.id));
    expect(testAnalyses.length).toBe(3);

    for (const analysis of testAnalyses) {
      expect(analysis.result).toBeDefined();
      expect(analysis.result).not.toBeNull();
      expect(analysis.result?.overallAffection).toBeDefined();
      expect(analysis.result?.userInvestment).toBeDefined();
      expect(analysis.result?.partnerInvestment).toBeDefined();
      expect(analysis.result?.profitLossRatio).toBeDefined();
    }
  });

  it("应该能够对比多个分析记录的数据", async () => {
    const analyses = await getAnalysisByUserId(testUserId);
    const testAnalyses = analyses.filter(a => testAnalysisIds.includes(a.id));

    expect(testAnalyses.length).toBe(3);

    // 模拟前端对比逻辑：获取每个分析的结果
    const mockContext: Context = {
      user: { id: testUserId, openId: "test-user", name: "Test User", role: "user" },
      req: {} as any,
      res: {} as any,
    };

    const caller = appRouter.createCaller(mockContext);
    const analysesWithResults = await caller.analysis.list();

    const selectedAnalyses = analysesWithResults.filter(a => testAnalysisIds.includes(a.id));

    // 验证雷达图数据可以正确生成
    const radarData = [
      {
        dimension: "好感度",
        ...Object.fromEntries(
          selectedAnalyses.map((a, idx) => [
            `关系${idx + 1}`,
            ((a.result?.overallAffection || 0) * 100).toFixed(1)
          ])
        )
      },
      {
        dimension: "盈亏比",
        ...Object.fromEntries(
          selectedAnalyses.map((a, idx) => [
            `关系${idx + 1}`,
            Math.min((a.result?.profitLossRatio || 0) * 50, 100).toFixed(1)
          ])
        )
      },
    ];

    expect(radarData).toBeDefined();
    expect(radarData.length).toBe(2);
    
    // 验证雷达图数据包含所有关系的数据
    const affectionData = radarData[0];
    expect(affectionData.dimension).toBe("好感度");
    expect(affectionData["关系1"]).toBeDefined();
    expect(affectionData["关系2"]).toBeDefined();
    expect(affectionData["关系3"]).toBeDefined();
    
    // 验证数据值在合理范围内（0-100）
    const values = [affectionData["关系1"], affectionData["关系2"], affectionData["关系3"]];
    values.forEach(value => {
      const numValue = parseFloat(value as string);
      expect(numValue).toBeGreaterThanOrEqual(0);
      expect(numValue).toBeLessThanOrEqual(100);
    });
  });

  it("应该能够正确计算和归一化各维度数据", async () => {
    const mockContext: Context = {
      user: { id: testUserId, openId: "test-user", name: "Test User", role: "user" },
      req: {} as any,
      res: {} as any,
    };

    const caller = appRouter.createCaller(mockContext);
    const analyses = await caller.analysis.list();
    const selectedAnalyses = analyses.filter(a => testAnalysisIds.includes(a.id));

    // 测试好感度数据（0-100）
    for (const analysis of selectedAnalyses) {
      const affectionValue = (analysis.result?.overallAffection || 0) * 100;
      expect(affectionValue).toBeGreaterThanOrEqual(0);
      expect(affectionValue).toBeLessThanOrEqual(100);
    }

    // 测试盈亏比数据（归一化到0-100）
    for (const analysis of selectedAnalyses) {
      const profitLossValue = Math.min((analysis.result?.profitLossRatio || 0) * 50, 100);
      expect(profitLossValue).toBeGreaterThanOrEqual(0);
      expect(profitLossValue).toBeLessThanOrEqual(100);
    }

    // 测试投入成本数据（0-100）
    for (const analysis of selectedAnalyses) {
      const userInvestmentValue = (analysis.result?.userInvestment || 0) * 100;
      const partnerInvestmentValue = (analysis.result?.partnerInvestment || 0) * 100;
      expect(userInvestmentValue).toBeGreaterThanOrEqual(0);
      expect(userInvestmentValue).toBeLessThanOrEqual(100);
      expect(partnerInvestmentValue).toBeGreaterThanOrEqual(0);
      expect(partnerInvestmentValue).toBeLessThanOrEqual(100);
    }
  });

  it("应该能够正确显示各项对比指标", async () => {
    const mockContext: Context = {
      user: { id: testUserId, openId: "test-user", name: "Test User", role: "user" },
      req: {} as any,
      res: {} as any,
    };

    const caller = appRouter.createCaller(mockContext);
    const analyses = await caller.analysis.list();
    const selectedAnalyses = analyses.filter(a => testAnalysisIds.includes(a.id));

    expect(selectedAnalyses.length).toBe(3);

    // 验证所有关键指标都存在
    for (const analysis of selectedAnalyses) {
      expect(analysis.result?.overallAffection).toBeDefined();
      expect(analysis.result?.profitLossRatio).toBeDefined();
      expect(analysis.result?.userInvestment).toBeDefined();
      expect(analysis.result?.partnerInvestment).toBeDefined();
      expect(analysis.result?.userMessageCount).toBeDefined();
      expect(analysis.result?.partnerMessageCount).toBeDefined();
      expect(analysis.totalMessages).toBeDefined();
    }

    // 验证数据的合理性
    for (const analysis of selectedAnalyses) {
      expect(analysis.result!.overallAffection).toBeGreaterThan(0);
      expect(analysis.result!.profitLossRatio).toBeGreaterThan(0);
      expect(analysis.result!.userMessageCount).toBeGreaterThan(0);
      expect(analysis.result!.partnerMessageCount).toBeGreaterThan(0);
    }
  });
});
