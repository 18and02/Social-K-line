import { describe, it, expect } from "vitest";
import {
  calculateInteractionIntensity,
  calculateReciprocityBalance,
  calculateResponseEngagement,
  calculateConversationDepth,
  calculateRhythmSync,
  calculatePositivityRatio,
  calculateRelationshipHealth,
  calculateImprovedProfitLoss,
  calculateTrendData,
  calculateAllMetrics,
  type MessageData,
  type BehaviorMetrics,
  type SemanticMetrics,
} from "./metricsEngine";

// 辅助函数：创建测试消息
function createMessage(
  id: number,
  sender: string,
  timestamp: Date,
  content: string = "test message",
  overrides: Partial<MessageData> = {}
): MessageData {
  return {
    id,
    sender,
    timestamp,
    messageLength: content.length,
    content,
    sentiment: 0.5,
    affection: 0.5,
    emotionalValue: 0.5,
    ...overrides,
  };
}

// 创建一组对话消息
function createConversation(
  userCount: number,
  partnerCount: number,
  startDate: Date = new Date("2025-01-01T10:00:00Z"),
  userName: string = "用户A"
): MessageData[] {
  const messages: MessageData[] = [];
  let id = 1;
  const totalCount = userCount + partnerCount;
  
  for (let i = 0; i < totalCount; i++) {
    const isUser = i % 2 === 0 ? (userCount > partnerCount ? true : false) : (userCount > partnerCount ? false : true);
    const sender = (i < userCount * 2 && i % 2 === 0) || (i >= partnerCount * 2) ? userName : "对方B";
    
    messages.push(createMessage(
      id++,
      i % 2 === 0 ? userName : "对方B",
      new Date(startDate.getTime() + i * 5 * 60 * 1000), // 每5分钟一条
      "这是一条测试消息内容"
    ));
  }
  
  return messages;
}

describe("行为层指标", () => {
  describe("calculateInteractionIntensity", () => {
    it("空消息返回0", () => {
      const result = calculateInteractionIntensity(
        [],
        new Date("2025-01-01"),
        new Date("2025-01-31")
      );
      expect(result).toBe(0);
    });

    it("大量消息返回较高值", () => {
      const messages: MessageData[] = [];
      // 创建30天的消息，每天50条
      for (let day = 0; day < 30; day++) {
        for (let msg = 0; msg < 50; msg++) {
          messages.push(createMessage(
            day * 50 + msg,
            msg % 2 === 0 ? "用户A" : "对方B",
            new Date(`2025-01-${String(day + 1).padStart(2, '0')}T${String(Math.floor(msg / 2)).padStart(2, '0')}:00:00Z`),
            "这是一条较长的测试消息内容，用于测试互动强度"
          ));
        }
      }

      const result = calculateInteractionIntensity(
        messages,
        new Date("2025-01-01"),
        new Date("2025-01-31")
      );
      expect(result).toBeGreaterThan(0.3);
      expect(result).toBeLessThanOrEqual(1);
    });

    it("返回值在0-1范围内", () => {
      const messages = createConversation(10, 10);
      const result = calculateInteractionIntensity(
        messages,
        new Date("2025-01-01"),
        new Date("2025-01-31")
      );
      expect(result).toBeGreaterThanOrEqual(0);
      expect(result).toBeLessThanOrEqual(1);
    });
  });

  describe("calculateReciprocityBalance", () => {
    it("空消息返回0.5", () => {
      expect(calculateReciprocityBalance([], "用户A")).toBe(0.5);
    });

    it("完全平衡的对话返回较高值", () => {
      // 创建多段对话，确保双方都有发起机会
      const messages: MessageData[] = [];
      for (let round = 0; round < 3; round++) {
        const baseTime = Date.now() + round * 3 * 60 * 60 * 1000; // 每轮间隔3小时
        for (let i = 0; i < 10; i++) {
          messages.push(createMessage(
            round * 10 + i,
            i % 2 === 0 ? (round % 2 === 0 ? "用户A" : "对方B") : (round % 2 === 0 ? "对方B" : "用户A"),
            new Date(baseTime + i * 5 * 60 * 1000),
            "这是一条测试消息"
          ));
        }
      }
      const result = calculateReciprocityBalance(messages, "用户A");
      // 消息数和字数平衡，发起次数也平衡，应该返回较高值
      expect(result).toBeGreaterThan(0.6);
    });

    it("严重不平衡的对话返回较低值", () => {
      const messages: MessageData[] = [];
      // 用户发90条，对方发10条
      for (let i = 0; i < 100; i++) {
        messages.push(createMessage(
          i,
          i < 90 ? "用户A" : "对方B",
          new Date(Date.now() + i * 5 * 60 * 1000),
          "测试消息"
        ));
      }
      const result = calculateReciprocityBalance(messages, "用户A");
      expect(result).toBeLessThan(0.5);
    });
  });

  describe("calculateResponseEngagement", () => {
    it("少于2条消息返回0.5", () => {
      const messages = [createMessage(1, "用户A", new Date())];
      expect(calculateResponseEngagement(messages, "用户A")).toBe(0.5);
    });

    it("快速回复返回较高值", () => {
      const messages: MessageData[] = [];
      for (let i = 0; i < 20; i++) {
        messages.push(createMessage(
          i,
          i % 2 === 0 ? "用户A" : "对方B",
          new Date(Date.now() + i * 2 * 60 * 1000), // 每2分钟回复
          "快速回复消息"
        ));
      }
      const result = calculateResponseEngagement(messages, "用户A");
      expect(result).toBeGreaterThan(0.3);
    });

    it("返回值在0-1范围内", () => {
      const messages = createConversation(10, 10);
      const result = calculateResponseEngagement(messages, "用户A");
      expect(result).toBeGreaterThanOrEqual(0);
      expect(result).toBeLessThanOrEqual(1);
    });
  });

  describe("calculateConversationDepth", () => {
    it("空消息返回0", () => {
      expect(calculateConversationDepth([])).toBe(0);
    });

    it("长对话返回较高值", () => {
      const messages: MessageData[] = [];
      // 一段50轮的深入对话
      for (let i = 0; i < 50; i++) {
        messages.push(createMessage(
          i,
          i % 2 === 0 ? "用户A" : "对方B",
          new Date(Date.now() + i * 3 * 60 * 1000), // 每3分钟
          "这是一段比较长的消息内容，用于测试对话深度指数的计算是否正确，需要足够长的文字"
        ));
      }
      const result = calculateConversationDepth(messages);
      expect(result).toBeGreaterThan(0.3);
    });

    it("返回值在0-1范围内", () => {
      const messages = createConversation(10, 10);
      const result = calculateConversationDepth(messages);
      expect(result).toBeGreaterThanOrEqual(0);
      expect(result).toBeLessThanOrEqual(1);
    });
  });

  describe("calculateRhythmSync", () => {
    it("少于2条消息返回0.5", () => {
      const messages = [createMessage(1, "用户A", new Date())];
      expect(calculateRhythmSync(messages, "用户A")).toBe(0.5);
    });

    it("相似模式的对话返回较高值", () => {
      const messages: MessageData[] = [];
      // 双方消息长度和时间模式相似
      for (let i = 0; i < 40; i++) {
        messages.push(createMessage(
          i,
          i % 2 === 0 ? "用户A" : "对方B",
          new Date(`2025-01-01T${String(10 + Math.floor(i / 4)).padStart(2, '0')}:${String((i % 4) * 15).padStart(2, '0')}:00Z`),
          "这是一条标准长度的消息"
        ));
      }
      const result = calculateRhythmSync(messages, "用户A");
      expect(result).toBeGreaterThan(0.5);
    });

    it("只有一方消息返回0", () => {
      const messages: MessageData[] = [];
      for (let i = 0; i < 10; i++) {
        messages.push(createMessage(i, "用户A", new Date(Date.now() + i * 60000)));
      }
      expect(calculateRhythmSync(messages, "用户A")).toBe(0);
    });
  });
});

describe("语义层指标", () => {
  describe("calculatePositivityRatio", () => {
    it("没有情感数据返回默认值5", () => {
      const messages = [createMessage(1, "用户A", new Date(), "test", { sentiment: undefined })];
      expect(calculatePositivityRatio(messages)).toBe(5.0);
    });

    it("全正面消息返回高比例", () => {
      const messages: MessageData[] = [];
      for (let i = 0; i < 10; i++) {
        messages.push(createMessage(i, "用户A", new Date(), "开心", { sentiment: 0.8 }));
      }
      const result = calculatePositivityRatio(messages);
      expect(result).toBeGreaterThanOrEqual(10); // 10正面 / 1（最小值）
    });

    it("5:1比例返回约5", () => {
      const messages: MessageData[] = [];
      // 5条正面
      for (let i = 0; i < 5; i++) {
        messages.push(createMessage(i, "用户A", new Date(), "开心", { sentiment: 0.8 }));
      }
      // 1条负面
      messages.push(createMessage(5, "用户A", new Date(), "难过", { sentiment: -0.8 }));
      
      const result = calculatePositivityRatio(messages);
      expect(result).toBe(5);
    });

    it("全负面消息返回0", () => {
      const messages: MessageData[] = [];
      for (let i = 0; i < 5; i++) {
        messages.push(createMessage(i, "用户A", new Date(), "难过", { sentiment: -0.8 }));
      }
      const result = calculatePositivityRatio(messages);
      expect(result).toBe(0);
    });
  });
});

describe("综合层指标", () => {
  describe("calculateRelationshipHealth", () => {
    it("所有维度满分返回接近1", () => {
      const behavior: BehaviorMetrics = {
        interactionIntensity: 1,
        reciprocityBalance: 1,
        responseEngagement: 1,
        conversationDepth: 1,
        rhythmSync: 1,
      };
      const semantic: SemanticMetrics = { positivityRatio: 10 };
      const result = calculateRelationshipHealth(behavior, semantic);
      expect(result).toBeGreaterThan(0.9);
    });

    it("所有维度最低返回接近0", () => {
      const behavior: BehaviorMetrics = {
        interactionIntensity: 0,
        reciprocityBalance: 0,
        responseEngagement: 0,
        conversationDepth: 0,
        rhythmSync: 0,
      };
      const semantic: SemanticMetrics = { positivityRatio: 0 };
      const result = calculateRelationshipHealth(behavior, semantic);
      expect(result).toBeLessThan(0.1);
    });

    it("返回值在0-1范围内", () => {
      const behavior: BehaviorMetrics = {
        interactionIntensity: 0.5,
        reciprocityBalance: 0.7,
        responseEngagement: 0.6,
        conversationDepth: 0.4,
        rhythmSync: 0.5,
      };
      const semantic: SemanticMetrics = { positivityRatio: 5 };
      const result = calculateRelationshipHealth(behavior, semantic);
      expect(result).toBeGreaterThanOrEqual(0);
      expect(result).toBeLessThanOrEqual(1);
    });
  });

  describe("calculateImprovedProfitLoss", () => {
    it("没有对方消息返回0.5", () => {
      const messages = [createMessage(1, "用户A", new Date())];
      expect(calculateImprovedProfitLoss(messages, "用户A")).toBe(0.5);
    });

    it("双方情感贡献平衡返回高值", () => {
      const messages: MessageData[] = [];
      for (let i = 0; i < 20; i++) {
        messages.push(createMessage(
          i,
          i % 2 === 0 ? "用户A" : "对方B",
          new Date(Date.now() + i * 60000),
          "开心的消息",
          { sentiment: 0.7, emotionalValue: 0.6 }
        ));
      }
      const result = calculateImprovedProfitLoss(messages, "用户A");
      expect(result).toBeGreaterThan(0.7);
    });

    it("返回值在0-1范围内", () => {
      const messages = createConversation(10, 10);
      const result = calculateImprovedProfitLoss(messages, "用户A");
      expect(result).toBeGreaterThanOrEqual(0);
      expect(result).toBeLessThanOrEqual(1);
    });
  });

  describe("calculateTrendData", () => {
    it("数据不足返回默认值", () => {
      const result = calculateTrendData([]);
      expect(result.stage).toBe("数据不足");
    });

    it("上升趋势返回升温阶段", () => {
      const klineData = [];
      for (let i = 0; i < 30; i++) {
        klineData.push({
          date: `2025-01-${String(i + 1).padStart(2, '0')}`,
          close: 0.3 + (i / 30) * 0.4, // 从0.3上升到0.7
        });
      }
      const result = calculateTrendData(klineData);
      expect(["稳定升温期", "快速升温期", "回暖期"]).toContain(result.stage);
      expect(result.shortTermTrend).toBeGreaterThan(0);
    });

    it("下降趋势返回降温阶段", () => {
      const klineData = [];
      for (let i = 0; i < 30; i++) {
        klineData.push({
          date: `2025-01-${String(i + 1).padStart(2, '0')}`,
          close: 0.8 - (i / 30) * 0.5, // 从0.8下降到0.3
        });
      }
      const result = calculateTrendData(klineData);
      expect(["持续降温期", "危机期", "波动期"]).toContain(result.stage);
      expect(result.shortTermTrend).toBeLessThan(0);
    });

    it("平稳数据返回稳定期", () => {
      const klineData = [];
      for (let i = 0; i < 30; i++) {
        klineData.push({
          date: `2025-01-${String(i + 1).padStart(2, '0')}`,
          close: 0.6 + (Math.random() - 0.5) * 0.02, // 在0.6附近微小波动
        });
      }
      const result = calculateTrendData(klineData);
      expect(result.volatility).toBeLessThan(0.2);
    });
  });
});

describe("calculateAllMetrics", () => {
  it("返回完整的指标结构", () => {
    const messages: MessageData[] = [];
    for (let i = 0; i < 20; i++) {
      messages.push(createMessage(
        i,
        i % 2 === 0 ? "用户A" : "对方B",
        new Date(Date.now() + i * 5 * 60 * 1000),
        "这是一条测试消息",
        { sentiment: 0.5, affection: 0.5, emotionalValue: 0.5 }
      ));
    }

    const klineData = [
      { date: "2025-01-01", close: 0.5 },
      { date: "2025-01-02", close: 0.55 },
      { date: "2025-01-03", close: 0.6 },
    ];

    const result = calculateAllMetrics(
      messages,
      "用户A",
      new Date("2025-01-01"),
      new Date("2025-01-31"),
      klineData
    );

    // 验证结构完整性
    expect(result).toHaveProperty("behavior");
    expect(result).toHaveProperty("semantic");
    expect(result).toHaveProperty("composite");

    // 验证行为层
    expect(result.behavior).toHaveProperty("interactionIntensity");
    expect(result.behavior).toHaveProperty("reciprocityBalance");
    expect(result.behavior).toHaveProperty("responseEngagement");
    expect(result.behavior).toHaveProperty("conversationDepth");
    expect(result.behavior).toHaveProperty("rhythmSync");

    // 验证语义层
    expect(result.semantic).toHaveProperty("positivityRatio");

    // 验证综合层
    expect(result.composite).toHaveProperty("relationshipHealth");
    expect(result.composite).toHaveProperty("improvedProfitLoss");
    expect(result.composite).toHaveProperty("trendData");

    // 验证所有值在合理范围
    expect(result.behavior.interactionIntensity).toBeGreaterThanOrEqual(0);
    expect(result.behavior.interactionIntensity).toBeLessThanOrEqual(1);
    expect(result.behavior.reciprocityBalance).toBeGreaterThanOrEqual(0);
    expect(result.behavior.reciprocityBalance).toBeLessThanOrEqual(1);
    expect(result.composite.relationshipHealth).toBeGreaterThanOrEqual(0);
    expect(result.composite.relationshipHealth).toBeLessThanOrEqual(1);
  });
});
