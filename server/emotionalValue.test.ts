import { describe, it, expect } from 'vitest';
import { generateKlineData } from './analysisEngine';

describe('情绪价值计算逻辑测试（新版：+1/0/-1模式）', () => {
  it('应该正确计算每天的情绪价值评分', () => {
    const messages = [
      // 第一天：对方情感强度明显更高（0.8 vs 0.4）
      { sender: '我', timestamp: new Date('2024-01-01 10:00'), affection: 0.5, emotionalValue: 0.4, messageLength: 100 },
      { sender: '对方', timestamp: new Date('2024-01-01 11:00'), affection: 0.7, emotionalValue: 0.8, messageLength: 150 },
      
      // 第二天：双方情感强度差不多（0.5 vs 0.6，不超过1.2倍阈值）
      { sender: '我', timestamp: new Date('2024-01-02 10:00'), affection: 0.5, emotionalValue: 0.5, messageLength: 100 },
      { sender: '对方', timestamp: new Date('2024-01-02 11:00'), affection: 0.6, emotionalValue: 0.6, messageLength: 100 },
      
      // 第三天：我的情感强度明显更高（0.9 vs 0.3）
      { sender: '我', timestamp: new Date('2024-01-03 10:00'), affection: 0.8, emotionalValue: 0.9, messageLength: 200 },
      { sender: '对方', timestamp: new Date('2024-01-03 11:00'), affection: 0.4, emotionalValue: 0.3, messageLength: 50 },
    ];

    const klineData = generateKlineData(messages, '我');

    expect(klineData).toHaveLength(3);
    
    // 第一天：对方付出更多 → +1
    expect(klineData[0].userEmotionalValue).toBe(1);
    expect(klineData[0].date).toBe('2024-01-01');
    
    // 第二天：差不多平衡 → 0
    expect(klineData[1].userEmotionalValue).toBe(0);
    expect(klineData[1].date).toBe('2024-01-02');
    
    // 第三天：我付出更多 → -1
    expect(klineData[2].userEmotionalValue).toBe(-1);
    expect(klineData[2].date).toBe('2024-01-03');
  });

  it('应该正确处理阈值边界情况', () => {
    const messages = [
      // 对方情感强度刚好是我的1.2倍（0.5 * 1.2 = 0.6）
      { sender: '我', timestamp: new Date('2024-01-01 10:00'), affection: 0.5, emotionalValue: 0.5, messageLength: 100 },
      { sender: '对方', timestamp: new Date('2024-01-01 11:00'), affection: 0.6, emotionalValue: 0.6, messageLength: 100 },
      
      // 对方情感强度超过我的1.2倍（0.5 * 1.2 = 0.6，实际0.61）
      { sender: '我', timestamp: new Date('2024-01-02 10:00'), affection: 0.5, emotionalValue: 0.5, messageLength: 100 },
      { sender: '对方', timestamp: new Date('2024-01-02 11:00'), affection: 0.7, emotionalValue: 0.61, messageLength: 100 },
    ];

    const klineData = generateKlineData(messages, '我');

    // 刚好1.2倍，不满足"明显高于"条件 → 0
    expect(klineData[0].userEmotionalValue).toBe(0);
    
    // 超过1.2倍，满足条件 → +1
    expect(klineData[1].userEmotionalValue).toBe(1);
  });

  it('应该正确计算整体情绪价值（多天平均）', () => {
    const messages = [
      // 5天数据：+1, 0, -1, +1, 0
      { sender: '我', timestamp: new Date('2024-01-01'), affection: 0.5, emotionalValue: 0.3, messageLength: 100 },
      { sender: '对方', timestamp: new Date('2024-01-01'), affection: 0.7, emotionalValue: 0.8, messageLength: 100 },
      
      { sender: '我', timestamp: new Date('2024-01-02'), affection: 0.5, emotionalValue: 0.5, messageLength: 100 },
      { sender: '对方', timestamp: new Date('2024-01-02'), affection: 0.6, emotionalValue: 0.5, messageLength: 100 },
      
      { sender: '我', timestamp: new Date('2024-01-03'), affection: 0.8, emotionalValue: 0.9, messageLength: 100 },
      { sender: '对方', timestamp: new Date('2024-01-03'), affection: 0.4, emotionalValue: 0.3, messageLength: 100 },
      
      { sender: '我', timestamp: new Date('2024-01-04'), affection: 0.5, emotionalValue: 0.4, messageLength: 100 },
      { sender: '对方', timestamp: new Date('2024-01-04'), affection: 0.7, emotionalValue: 0.7, messageLength: 100 },
      
      { sender: '我', timestamp: new Date('2024-01-05'), affection: 0.5, emotionalValue: 0.6, messageLength: 100 },
      { sender: '对方', timestamp: new Date('2024-01-05'), affection: 0.6, emotionalValue: 0.6, messageLength: 100 },
    ];

    const klineData = generateKlineData(messages, '我');
    
    // 计算整体情绪价值 = (+1 + 0 + -1 + 1 + 0) / 5 = 0.2
    const overallEmotionalValue = klineData.reduce((sum, day) => sum + day.userEmotionalValue, 0) / klineData.length;
    
    expect(overallEmotionalValue).toBeCloseTo(0.2, 2);
  });

  it('应该处理只有一方发消息的情况', () => {
    const messages = [
      // 只有我发消息
      { sender: '我', timestamp: new Date('2024-01-01'), affection: 0.5, emotionalValue: 0.8, messageLength: 100 },
      { sender: '我', timestamp: new Date('2024-01-01'), affection: 0.6, emotionalValue: 0.7, messageLength: 100 },
    ];

    const klineData = generateKlineData(messages, '我');
    
    // 对方没有消息，情感强度为0，我的明显更高 → -1
    expect(klineData[0].userEmotionalValue).toBe(-1);
  });

  it('应该处理情绪价值为0的消息', () => {
    const messages = [
      // 双方都是敷衍回复（emotionalValue = 0）
      { sender: '我', timestamp: new Date('2024-01-01'), affection: 0.5, emotionalValue: 0, messageLength: 10 },
      { sender: '对方', timestamp: new Date('2024-01-01'), affection: 0.5, emotionalValue: 0, messageLength: 10 },
    ];

    const klineData = generateKlineData(messages, '我');
    
    // 双方情感强度都是0，差不多 → 0
    expect(klineData[0].userEmotionalValue).toBe(0);
  });

  it('应该正确处理多条消息的平均情感强度', () => {
    const messages = [
      // 我发了3条消息，平均情感强度 = (0.3 + 0.4 + 0.5) / 3 = 0.4
      { sender: '我', timestamp: new Date('2024-01-01 10:00'), affection: 0.5, emotionalValue: 0.3, messageLength: 100 },
      { sender: '我', timestamp: new Date('2024-01-01 11:00'), affection: 0.5, emotionalValue: 0.4, messageLength: 100 },
      { sender: '我', timestamp: new Date('2024-01-01 12:00'), affection: 0.5, emotionalValue: 0.5, messageLength: 100 },
      
      // 对方发了2条消息，平均情感强度 = (0.8 + 0.9) / 2 = 0.85
      { sender: '对方', timestamp: new Date('2024-01-01 13:00'), affection: 0.7, emotionalValue: 0.8, messageLength: 100 },
      { sender: '对方', timestamp: new Date('2024-01-01 14:00'), affection: 0.8, emotionalValue: 0.9, messageLength: 100 },
    ];

    const klineData = generateKlineData(messages, '我');
    
    // 对方平均0.85，我平均0.4，对方明显更高（0.85 > 0.4 * 1.2 = 0.48）→ +1
    expect(klineData[0].userEmotionalValue).toBe(1);
  });

  it('应该验证整体情绪价值范围在-1到+1之间', () => {
    const messages = [
      { sender: '我', timestamp: new Date('2024-01-01'), affection: 0.5, emotionalValue: 0.1, messageLength: 100 },
      { sender: '对方', timestamp: new Date('2024-01-01'), affection: 0.9, emotionalValue: 0.9, messageLength: 100 },
      
      { sender: '我', timestamp: new Date('2024-01-02'), affection: 0.9, emotionalValue: 0.9, messageLength: 100 },
      { sender: '对方', timestamp: new Date('2024-01-02'), affection: 0.5, emotionalValue: 0.1, messageLength: 100 },
    ];

    const klineData = generateKlineData(messages, '我');
    const overallEmotionalValue = klineData.reduce((sum, day) => sum + day.userEmotionalValue, 0) / klineData.length;
    
    // 验证范围
    expect(overallEmotionalValue).toBeGreaterThanOrEqual(-1);
    expect(overallEmotionalValue).toBeLessThanOrEqual(1);
  });
});
