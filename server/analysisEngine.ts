import { invokeLLM } from "./_core/llm";
import type { ParsedMessage } from "./chatParser";

/**
 * 情感分析结果
 */
export interface SentimentAnalysis {
  sentiment: number; // -1 到 1，负面到正面
  affection: number; // 0 到 1，好感度
  emotionalValue: number; // 0 到 1，情绪价值
}

/**
 * 批量消息分析结果
 */
export interface BatchAnalysisResult {
  messageAnalyses: Array<{
    messageId: number;
    analysis: SentimentAnalysis;
  }>;
}

/**
 * K线数据点
 */
export interface KlineDataPoint {
  date: string; // 日期
  timestamp: number;
  open: number; // 开盘好感度
  close: number; // 收盘好感度
  high: number; // 最高好感度
  low: number; // 最低好感度
  userInvestment: number; // 用户投入
  partnerInvestment: number; // 对方投入
  userEmotionalValue: number; // 用户情绪价值
  partnerEmotionalValue: number; // 对方情绪价值
  messageCount: number; // 消息数量
}

/**
 * 特殊事件检测结果
 */
export interface DetectedEvent {
  eventType: "important_conversation" | "emotional_turning_point" | "long_silence" | "high_affection" | "low_affection" | "conflict" | "reconciliation";
  eventDate: Date;
  description: string;
  relatedMessageIds: number[];
}

/**
 * 使用LLM批量分析消息情感
 */
/**
 * 智能采样消息（用于大文件优化）
 */
function sampleMessages(
  messages: Array<{ id: number; content: string; sender: string }>,
  maxSamples: number = 500
): Array<{ id: number; content: string; sender: string; isKey: boolean }> {
  // 动态调整采样数量：超大文件减少采样以提高速度
  let adjustedMaxSamples = maxSamples;
  if (messages.length > 20000) {
    adjustedMaxSamples = 300; // 超大文件采样300条
  } else if (messages.length > 10000) {
    adjustedMaxSamples = 400; // 大文件采样400条
  }
  
  if (messages.length <= adjustedMaxSamples) {
    return messages.map(m => ({ ...m, isKey: true }));
  }
  
  // 过滤掉过短的消息
  const meaningfulMessages = messages.filter(m => m.content.length >= 5);
  
  // 计算采样间隔
  const interval = Math.floor(meaningfulMessages.length / adjustedMaxSamples);
  const sampled: Array<{ id: number; content: string; sender: string; isKey: boolean }> = [];
  
  // 均匀采样
  for (let i = 0; i < meaningfulMessages.length; i += interval) {
    sampled.push({ ...meaningfulMessages[i], isKey: true });
  }
  
  // 确保采样数量不超过adjustedMaxSamples
  return sampled.slice(0, adjustedMaxSamples);
}

export async function analyzeMessagesBatch(
  messages: Array<{ id: number; content: string; sender: string }>,
  batchSize: number = 100,
  useSampling: boolean = true,
  maxSamples: number = 500,
  onProgress?: (current: number, total: number, message: string) => Promise<void>
): Promise<Map<number, SentimentAnalysis>> {
  const results = new Map<number, SentimentAnalysis>();
  
  // 对于大文件，使用采样策略
  const messagesToAnalyze = useSampling && messages.length > maxSamples
    ? sampleMessages(messages, maxSamples)
    : messages.map(m => ({ ...m, isKey: true }));
  
  console.log(`[Analysis] 总消息数: ${messages.length}, 实际分析: ${messagesToAnalyze.length}`);
  
  // 分批处理
  const totalBatches = Math.ceil(messagesToAnalyze.length / batchSize);
  for (let i = 0; i < messagesToAnalyze.length; i += batchSize) {
    const batch = messagesToAnalyze.slice(i, i + batchSize);
    const currentBatch = Math.floor(i / batchSize) + 1;
    
    // 更新进度
    if (onProgress) {
      await onProgress(
        currentBatch,
        totalBatches,
        `正在分析第 ${currentBatch}/${totalBatches} 批消息...`
      );
    }
    
    const prompt = `你是一个专业的情感分析专家。请分析以下聊天消息的情感特征。

对于每条消息，请评估：
1. sentiment（情感倾向）：-1（非常负面）到 1（非常正面）
   - 负面情绪（愤怒、悲伤、抱怨）→ -1 到 -0.3
   - 中性 → -0.3 到 0.3
   - 正面情绪（开心、兴奋、感激）→ 0.3 到 1

2. affection（好感度）：0（无好感）到 1（非常有好感）
   - 评估发送者对接收者的好感程度
   - 冷淡、疏离 → 0.0-0.3
   - 普通朋友 → 0.4-0.6
   - 亲密关系 → 0.7-1.0
   
3. emotionalValue（情绪价值）：0（无情绪价值）到 1（极高情绪价值）
   - 评估这条消息能给接收者带来多少情绪上的价值和满足感
   - 0.0-0.2：无价值（敷衍回复）
   - 0.3-0.5：普通价值（日常聊天）
   - 0.6-0.8：较高价值（关心、分享、幽默）
   - 0.9-1.0：极高价值（深度情感支持、让人开心）

消息列表：
${batch.map((m, idx) => `[${idx}] ${m.sender}: ${m.content}`).join('\n')}

请以JSON格式返回分析结果，格式如下：
{
  "analyses": [
    { "index": 0, "sentiment": 0.8, "affection": 0.7, "emotionalValue": 0.6 },
    ...
  ]
}`;

    try {
      const response = await invokeLLM({
        messages: [
          {
            role: "system",
            content: "你是一个专业的情感分析专家，擅长分析聊天记录中的情感倾向、好感度和情绪价值。",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "sentiment_analysis",
            strict: true,
            schema: {
              type: "object",
              properties: {
                analyses: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      index: { type: "integer" },
                      sentiment: { type: "number" },
                      affection: { type: "number" },
                      emotionalValue: { type: "number" },
                    },
                    required: ["index", "sentiment", "affection", "emotionalValue"],
                    additionalProperties: false,
                  },
                },
              },
              required: ["analyses"],
              additionalProperties: false,
            },
          },
        },
      });

      const content = response.choices[0]?.message?.content;
      if (content && typeof content === 'string') {
        const parsed = JSON.parse(content);
        for (const analysis of parsed.analyses) {
          const message = batch[analysis.index];
          if (message) {
            results.set(message.id, {
              sentiment: analysis.sentiment,
              affection: analysis.affection,
              emotionalValue: analysis.emotionalValue,
            });
          }
        }
      }
    } catch (error) {
      console.error(`批量分析失败 (batch ${i / batchSize}):`, error);
      // 为失败的批次设置默认值
      for (const message of batch) {
        results.set(message.id, {
          sentiment: 0,
          affection: 0.5,
          emotionalValue: 0.5,
        });
      }
    }
  }
  
  return results;
}

/**
 * 计算投入成本
 */
export function calculateInvestment(
  messages: Array<{ sender: string; messageLength: number; timestamp: Date }>,
  userName: string
): { userInvestment: number; partnerInvestment: number } {
  let userMessageCount = 0;
  let partnerMessageCount = 0;
  let userTotalLength = 0;
  let partnerTotalLength = 0;
  
  for (const msg of messages) {
    if (msg.sender === userName) {
      userMessageCount++;
      userTotalLength += msg.messageLength;
    } else {
      partnerMessageCount++;
      partnerTotalLength += msg.messageLength;
    }
  }
  
  // 投入成本 = 消息数量权重 * 0.5 + 消息长度权重 * 0.5
  const totalMessages = userMessageCount + partnerMessageCount;
  const totalLength = userTotalLength + partnerTotalLength;
  
  const userInvestment = totalMessages > 0 && totalLength > 0
    ? (userMessageCount / totalMessages) * 0.5 + (userTotalLength / totalLength) * 0.5
    : 0.5;
    
  const partnerInvestment = totalMessages > 0 && totalLength > 0
    ? (partnerMessageCount / totalMessages) * 0.5 + (partnerTotalLength / totalLength) * 0.5
    : 0.5;
  
  return { userInvestment, partnerInvestment };
}

/**
 * 计算响应时间
 */
export function calculateResponseTimes(
  messages: Array<{ sender: string; timestamp: Date }>,
  userName: string
): { userAvgResponseTime: number; partnerAvgResponseTime: number } {
  const userResponseTimes: number[] = [];
  const partnerResponseTimes: number[] = [];
  
  for (let i = 1; i < messages.length; i++) {
    const prevMsg = messages[i - 1];
    const currMsg = messages[i];
    
    if (prevMsg.sender !== currMsg.sender) {
      const responseTime = (currMsg.timestamp.getTime() - prevMsg.timestamp.getTime()) / 1000 / 60; // 分钟
      
      if (currMsg.sender === userName) {
        userResponseTimes.push(responseTime);
      } else {
        partnerResponseTimes.push(responseTime);
      }
    }
  }
  
  const userAvg = userResponseTimes.length > 0
    ? userResponseTimes.reduce((a, b) => a + b, 0) / userResponseTimes.length
    : 0;
    
  const partnerAvg = partnerResponseTimes.length > 0
    ? partnerResponseTimes.reduce((a, b) => a + b, 0) / partnerResponseTimes.length
    : 0;
  
  return {
    userAvgResponseTime: userAvg,
    partnerAvgResponseTime: partnerAvg,
  };
}

/**
 * 计算主动发起次数
 */
export function calculateInitiativeCounts(
  messages: Array<{ sender: string; timestamp: Date }>,
  userName: string
): { userInitiativeCount: number; partnerInitiativeCount: number } {
  let userInitiativeCount = 0;
  let partnerInitiativeCount = 0;
  
  const silenceThreshold = 2 * 60 * 60 * 1000; // 2小时无消息视为新对话
  
  for (let i = 0; i < messages.length; i++) {
    const currMsg = messages[i];
    const prevMsg = messages[i - 1];
    
    // 第一条消息或距离上条消息超过阈值
    if (!prevMsg || (currMsg.timestamp.getTime() - prevMsg.timestamp.getTime()) > silenceThreshold) {
      if (currMsg.sender === userName) {
        userInitiativeCount++;
      } else {
        partnerInitiativeCount++;
      }
    }
  }
  
  return { userInitiativeCount, partnerInitiativeCount };
}

/**
 * 生成K线数据
 */
export function generateKlineData(
  messages: Array<{
    sender: string;
    timestamp: Date;
    affection?: number;
    emotionalValue?: number;
    messageLength: number;
  }>,
  userName: string
): KlineDataPoint[] {
  // 按天分组
  const dayGroups = new Map<string, typeof messages>();
  
  for (const msg of messages) {
    const dateKey = msg.timestamp.toISOString().split('T')[0];
    if (!dayGroups.has(dateKey)) {
      dayGroups.set(dateKey, []);
    }
    dayGroups.get(dateKey)!.push(msg);
  }
  
  const klineData: KlineDataPoint[] = [];
  
  for (const [dateKey, dayMessages] of Array.from(dayGroups.entries()).sort()) {
    const affections = dayMessages
      .filter(m => m.affection !== undefined && m.affection !== null)
      .map(m => m.affection!);
    
    if (affections.length === 0) continue;
    
    const userMessages = dayMessages.filter(m => m.sender === userName);
    const partnerMessages = dayMessages.filter(m => m.sender !== userName);
    
    const userInvestment = userMessages.reduce((sum, m) => sum + m.messageLength, 0);
    const partnerInvestment = partnerMessages.reduce((sum, m) => sum + m.messageLength, 0);
    const totalInvestment = userInvestment + partnerInvestment;
    
    // 计算当天双方的平均情感强度
    const userEmotionalIntensity = userMessages
      .filter(m => m.emotionalValue !== undefined)
      .reduce((sum, m) => sum + m.emotionalValue!, 0) / Math.max(userMessages.length, 1);
      
    const partnerEmotionalIntensity = partnerMessages
      .filter(m => m.emotionalValue !== undefined)
      .reduce((sum, m) => sum + m.emotionalValue!, 0) / Math.max(partnerMessages.length, 1);
    
    // 根据情感强度对比计算当天的情绪价值评分（+1/0/-1）
    let dailyEmotionalScore = 0;
    const threshold = 1.2; // 阈值：一方要明显高于另一方
    
    if (partnerEmotionalIntensity > userEmotionalIntensity * threshold) {
      dailyEmotionalScore = 1; // 对方付出更多
    } else if (userEmotionalIntensity > partnerEmotionalIntensity * threshold) {
      dailyEmotionalScore = -1; // 我付出更多
    }
    // 否则为0（差不多平衡）
    
    klineData.push({
      date: dateKey,
      timestamp: new Date(dateKey).getTime(),
      open: affections[0],
      close: affections[affections.length - 1],
      high: Math.max(...affections),
      low: Math.min(...affections),
      userInvestment: totalInvestment > 0 ? userInvestment / totalInvestment : 0.5,
      partnerInvestment: totalInvestment > 0 ? partnerInvestment / totalInvestment : 0.5,
      userEmotionalValue: dailyEmotionalScore, // 存储当天的情绪价值评分（+1/0/-1）
      partnerEmotionalValue: dailyEmotionalScore, // 为了兼容现有代码，两个字段存储相同的值
      messageCount: dayMessages.length,
    });
  }
  
  return klineData;
}

/**
 * 检测特殊事件
 */
export function detectSpecialEvents(
  messages: Array<{
    id: number;
    timestamp: Date;
    affection?: number;
    sentiment?: number;
  }>
): DetectedEvent[] {
  const events: DetectedEvent[] = [];
  const eventTimestamps = new Set<number>(); // 用于去重
  
  // 检测情绪转折点
  for (let i = 2; i < messages.length; i++) {
    const prev = messages[i - 2];
    const curr = messages[i - 1];
    const next = messages[i];
    
    if (prev.affection !== undefined && curr.affection !== undefined && next.affection !== undefined) {
      const change1 = curr.affection - prev.affection;
      const change2 = next.affection - curr.affection;
      
      // 降低阈值，更容易检测到情绪波动
      if (Math.abs(change1) > 0.2 || Math.abs(change2) > 0.2) {
        const timestamp = curr.timestamp.getTime();
        if (!eventTimestamps.has(timestamp)) {
          events.push({
            eventType: "emotional_turning_point",
            eventDate: curr.timestamp,
            description: change2 > 0 ? "情绪明显好转" : "情绪明显下降",
            relatedMessageIds: [prev.id, curr.id, next.id],
          });
          eventTimestamps.add(timestamp);
        }
      }
    }
  }
  
  // 检测高好感度时刻（降低阈值）
  for (const msg of messages) {
    if (msg.affection !== undefined && msg.affection > 0.75) {
      const timestamp = msg.timestamp.getTime();
      if (!eventTimestamps.has(timestamp)) {
        events.push({
          eventType: "high_affection",
          eventDate: msg.timestamp,
          description: "高好感度互动",
          relatedMessageIds: [msg.id],
        });
        eventTimestamps.add(timestamp);
      }
    }
  }
  
  // 检测低好感度时刻（降低阈值）
  for (const msg of messages) {
    if (msg.affection !== undefined && msg.affection < 0.35) {
      const timestamp = msg.timestamp.getTime();
      if (!eventTimestamps.has(timestamp)) {
        events.push({
          eventType: "low_affection",
          eventDate: msg.timestamp,
          description: "低好感度互动",
          relatedMessageIds: [msg.id],
        });
        eventTimestamps.add(timestamp);
      }
    }
  }
  
  // 检测长时间沉默
  for (let i = 1; i < messages.length; i++) {
    const prev = messages[i - 1];
    const curr = messages[i];
    const silenceDays = (curr.timestamp.getTime() - prev.timestamp.getTime()) / (1000 * 60 * 60 * 24);
    
    if (silenceDays > 7) {
      events.push({
        eventType: "long_silence",
        eventDate: curr.timestamp,
        description: `${Math.floor(silenceDays)}天未联系`,
        relatedMessageIds: [prev.id, curr.id],
      });
    }
  }
  
  return events;
}

/**
 * 生成AI交际建议
 */
/**
 * 生成特殊事件的对话摘要
 */
export async function generateEventSummary(
  event: {
    eventType: string;
    eventDate: Date;
    description: string;
  },
  relatedMessages: Array<{
    sender: string;
    content: string;
    timestamp: Date;
  }>,
  contextMessages: Array<{
    sender: string;
    content: string;
    timestamp: Date;
  }>
): Promise<string> {
  const prompt = `你是一位专业的人际关系分析师。请基于以下信息，生成一个简洁的对话摘要（100-200字）：

事件类型：${event.description}
事件时间：${event.eventDate.toLocaleString('zh-CN')}

相关对话：
${contextMessages.map(m => `${m.sender} (${new Date(m.timestamp).toLocaleTimeString('zh-CN')}): ${m.content}`).join('\n')}

请生成摘要，包括：
1. 当时发生了什么（不要透露具体的敏感信息，只描述事件类型）
2. 为什么这是一个特殊时刻
3. 对关系的影响

注意：不要包含具体的姓名、地点、电话等敏感信息，用“对方”、“我”等代称。`;

  try {
    const response = await invokeLLM({
      messages: [
        { role: "system", content: "你是一位专业的人际关系分析师。" },
        { role: "user", content: prompt },
      ],
    });

    const content = response.choices[0]?.message?.content;
    return typeof content === 'string' ? content : "无法生成摘要";
  } catch (error) {
    console.error("生成事件摘要失败:", error);
    return "暂时无法生成摘要，请稍后再试";
  }
}

/**
 * 生成AI交际建议
 */
export async function generateAdvice(
  analysisData: {
    overallAffection: number;
    profitLossRatio: number;
    userInvestment: number;
    partnerInvestment: number;
    userInitiativeCount: number;
    partnerInitiativeCount: number;
    specialEvents: DetectedEvent[];
    // 新增指标
    interactionIntensity?: number;
    reciprocityBalance?: number;
    responseEngagement?: number;
    conversationDepth?: number;
    rhythmSync?: number;
    positivityRatio?: number;
    relationshipHealth?: number;
    improvedProfitLoss?: number;
    trendStage?: string;
    trendDescription?: string;
  }
): Promise<string> {
  const prompt = `你是一位专业的人际关系顾问。基于以下多维度社交关系分析数据，请提供专业的交际建议：

## 基础指标
整体好感度: ${(analysisData.overallAffection * 100).toFixed(1)}%
用户投入: ${(analysisData.userInvestment * 100).toFixed(1)}%
对方投入: ${(analysisData.partnerInvestment * 100).toFixed(1)}%
用户主动发起次数: ${analysisData.userInitiativeCount}
对方主动发起次数: ${analysisData.partnerInitiativeCount}

## 行为层指标（0-1，越高越好）
互动强度指数: ${(analysisData.interactionIntensity ?? 0).toFixed(2)} （反映双方互动的总量和频率）
互惠平衡度: ${(analysisData.reciprocityBalance ?? 0).toFixed(2)} （双方付出的对称程度，1=完全平衡）
响应积极度: ${(analysisData.responseEngagement ?? 0).toFixed(2)} （回复的速度、率和一致性）
对话深度指数: ${(analysisData.conversationDepth ?? 0).toFixed(2)} （对话的长度和深入程度）
节奏同步度: ${(analysisData.rhythmSync ?? 0).toFixed(2)} （双方沟通模式的匹配度）

## 语义层指标
情感正负比: ${(analysisData.positivityRatio ?? 5).toFixed(1)} （正面消息与负面消息的比例，Gottman研究表明5:1为健康阈值）

## 综合层指标
关系健康指数: ${(analysisData.relationshipHealth ?? 0).toFixed(2)} （0-1，综合衡量关系质量）
改进版盈亏比: ${(analysisData.improvedProfitLoss ?? 0).toFixed(2)} （0-1，双方收益的平衡度）
关系阶段: ${analysisData.trendStage ?? '未知'}
阶段描述: ${analysisData.trendDescription ?? ''}

请基于以上数据，从以下几个方面给出建议：
1. **关系健康度评估**：基于关系健康指数和关系阶段给出总体评价
2. **互惠平衡分析**：基于互惠平衡度和盈亏比分析双方付出是否对等
3. **互动质量分析**：基于响应积极度、对话深度和节奏同步度评估互动质量
4. **情感氛围评估**：基于情感正负比分析关系的情感基调（参考Gottman 5:1黄金比例）
5. **具体改进建议**：针对得分最低的2-3个维度给出可操作的建议

请用温和、专业的语气，给出实用的建议。注意：不要重复列出数据，而是基于数据给出洞察和建议。`;

  try {
    const response = await invokeLLM({
      messages: [
        {
          role: "system",
          content: "你是一位经验丰富的人际关系顾问，擅长分析社交关系并提供实用的改进建议。",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
    });

    const content = response.choices[0]?.message?.content;
    return (typeof content === 'string' ? content : '') || "暂无建议";
  } catch (error) {
    console.error("生成建议失败:", error);
    return "生成建议时出现错误，请稍后重试。";
  }
}
