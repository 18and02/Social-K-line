import { describe, it, expect, beforeAll } from "vitest";
import { appRouter } from "./routers";
import { createAnalysis, createAnalysisResult, createShare } from "./db";

describe("分享功能测试", () => {
  let testUserId: number;
  let testAnalysisId: number;

  beforeAll(async () => {
    // 创建测试用户和分析记录
    testUserId = Math.floor(Math.random() * 1000000);

    // 插入测试分析记录
    testAnalysisId = await createAnalysis({
      userId: testUserId,
      title: "测试分享分析",
      chatPartnerName: "测试对象",
      fileUrl: "https://example.com/test.txt",
      fileKey: "test.txt",
      fileName: "test.txt",
      fileSize: 1024,
      status: "completed",
      totalMessages: 100,
    });

    // 插入测试分析结果
    await createAnalysisResult({
      analysisId: testAnalysisId,
      overallAffection: 0.75,
      userInvestment: 0.6,
      partnerInvestment: 0.4,
      userEmotionalValue: 0.5,
      partnerEmotionalValue: 0.7,
      profitLossRatio: 1.2,
      userMessageCount: 60,
      partnerMessageCount: 40,
      userInitiativeCount: 10,
      partnerInitiativeCount: 8,
      userAvgResponseTime: 5.5,
      partnerAvgResponseTime: 3.2,
      klineData: [
        {
          date: "2024-01-01",
          open: 0.7,
          high: 0.8,
          low: 0.6,
          close: 0.75,
          messageCount: 10,
          userInvestment: 0.6,
          partnerInvestment: 0.4,
          emotionalValue: 1,
        },
      ],
    });
  });

  it("应该能够创建分享链接", async () => {
    const caller = appRouter.createCaller({
      user: { id: testUserId, name: "Test User", role: "user" },
    });

    const result = await caller.analysis.createShare({ analysisId: testAnalysisId });

    expect(result).toBeDefined();
    expect(result.shareToken).toBeDefined();
    expect(result.shareUrl).toContain("/share/");
    expect(result.expiresAt).toBeInstanceOf(Date);

    // 验证过期时间是24小时后
    const now = new Date();
    const expiresAt = new Date(result.expiresAt);
    const hoursDiff = (expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60);
    expect(hoursDiff).toBeGreaterThan(23);
    expect(hoursDiff).toBeLessThan(25);
  });

  it("应该能够通过分享链接获取分析结果", async () => {
    // 先创建分享
    const caller = appRouter.createCaller({
      user: { id: testUserId, name: "Test User", role: "user" },
    });

    const shareResult = await caller.analysis.createShare({ analysisId: testAnalysisId });

    // 通过公开API获取分享内容（无需登录）
    const publicCaller = appRouter.createCaller({});
    const sharedData = await publicCaller.analysis.getSharedAnalysis({
      shareToken: shareResult.shareToken,
    });

    expect(sharedData).toBeDefined();
    expect(sharedData.analysis.title).toBe("测试分享分析");
    expect(sharedData.analysis.chatPartnerName).toBe("测试对象");
    expect(sharedData.result).toBeDefined();
    expect(sharedData.result.overallAffection).toBe(0.75);
    expect(sharedData.klineData).toBeDefined();
    expect(sharedData.klineData.length).toBeGreaterThan(0);
    expect(sharedData.viewCount).toBe(1); // 第一次查看
  });

  it("应该能够统计查看次数", async () => {
    // 创建分享
    const caller = appRouter.createCaller({
      user: { id: testUserId, name: "Test User", role: "user" },
    });

    const shareResult = await caller.analysis.createShare({ analysisId: testAnalysisId });

    // 多次查看
    const publicCaller = appRouter.createCaller({});
    await publicCaller.analysis.getSharedAnalysis({ shareToken: shareResult.shareToken });
    await publicCaller.analysis.getSharedAnalysis({ shareToken: shareResult.shareToken });
    const result3 = await publicCaller.analysis.getSharedAnalysis({
      shareToken: shareResult.shareToken,
    });

    expect(result3.viewCount).toBe(3);
  });

  it("应该拒绝无效的分享token", async () => {
    const publicCaller = appRouter.createCaller({});

    await expect(
      publicCaller.analysis.getSharedAnalysis({ shareToken: "invalid-token-123" })
    ).rejects.toThrow("分享链接不存在");
  });

  it("应该拒绝过期的分享链接", async () => {
    // 创建一个已过期的分享记录
    const expiredToken = "expired-token-" + Date.now();
    await createShare({
      analysisId: testAnalysisId,
      shareToken: expiredToken,
      expiresAt: new Date(Date.now() - 1000 * 60 * 60), // 1小时前过期
    });

    const publicCaller = appRouter.createCaller({});

    await expect(
      publicCaller.analysis.getSharedAnalysis({ shareToken: expiredToken })
    ).rejects.toThrow("分享链接已过期");
  });

  it("应该计算整体情绪价值", async () => {
    // 创建分享
    const caller = appRouter.createCaller({
      user: { id: testUserId, name: "Test User", role: "user" },
    });

    const shareResult = await caller.analysis.createShare({ analysisId: testAnalysisId });

    // 获取分享内容
    const publicCaller = appRouter.createCaller({});
    const sharedData = await publicCaller.analysis.getSharedAnalysis({
      shareToken: shareResult.shareToken,
    });

    // 验证情绪价值计算
    expect(sharedData.result.emotionalValue).toBeDefined();
    expect(sharedData.result.emotionalValue).toBe(1); // K线数据中只有一天，emotionalValue=1
  });
});
