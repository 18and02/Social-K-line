/**
 * 指标量化引擎 - 基于学术研究的社交关系量化指标计算
 * 
 * 参考文献：
 * - Gilbert & Karahalios (2009): Predicting Tie Strength With Social Media
 * - Gottman (1998): 5:1 黄金比例
 * - Ireland et al. (2011): Language Style Matching
 * - Emmers-Sommer (2004): Communication Quality and Quantity
 */

// ============================================================
// 类型定义
// ============================================================

export interface MessageData {
  id: number;
  sender: string;
  timestamp: Date;
  messageLength: number;
  content: string;
  sentiment?: number;
  affection?: number;
  emotionalValue?: number;
}

export interface BehaviorMetrics {
  interactionIntensity: number;   // 互动强度指数 0-1
  reciprocityBalance: number;     // 互惠平衡度 0-1
  responseEngagement: number;     // 响应积极度 0-1
  conversationDepth: number;      // 对话深度指数 0-1
  rhythmSync: number;             // 对话节奏同步度 0-1
}

export interface SemanticMetrics {
  positivityRatio: number;        // 情感正负比 (原始值)
}

export interface CompositeMetrics {
  relationshipHealth: number;     // 关系健康指数 0-1
  improvedProfitLoss: number;     // 改进版盈亏比 0-1
  trendData: TrendData;           // 关系趋势数据
}

export interface TrendData {
  shortTermTrend: number;         // 7日趋势斜率
  midTermTrend: number;           // 30日趋势斜率
  trendConsistency: boolean;      // 短期与中期趋势是否一致
  volatility: number;             // 波动率
  stage: string;                  // 关系阶段判断
  stageDescription: string;       // 阶段描述
}

export interface AllMetrics {
  behavior: BehaviorMetrics;
  semantic: SemanticMetrics;
  composite: CompositeMetrics;
}

// ============================================================
// 工具函数
// ============================================================

/** Min-Max 标准化到 0-1 */
function normalize(value: number, min: number, max: number): number {
  if (max === min) return 0.5;
  return Math.max(0, Math.min(1, (value - min) / (max - min)));
}

/** 计算标准差 */
function stdDev(arr: number[]): number {
  if (arr.length < 2) return 0;
  const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
  const variance = arr.reduce((sum, v) => sum + (v - mean) ** 2, 0) / arr.length;
  return Math.sqrt(variance);
}

/** 余弦相似度 */
function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

// ============================================================
// 行为层指标
// ============================================================

/**
 * 3.1.1 互动强度指数 (Interaction Intensity Index)
 * 
 * 理论基础：Gilbert的互动强度维度，是关系强度最强的预测因子。
 * 
 * 计算方法：
 * 互动强度 = w1×标准化(总消息数) + w2×标准化(总字数) + w3×标准化(活跃天数占比) + w4×标准化(日均消息数)
 * 权重：w1=0.25, w2=0.25, w3=0.30, w4=0.20
 */
export function calculateInteractionIntensity(
  messages: MessageData[],
  startDate: Date,
  endDate: Date
): number {
  if (messages.length === 0) return 0;

  const totalMessages = messages.length;
  const totalWords = messages.reduce((sum, m) => sum + m.messageLength, 0);

  // 计算活跃天数
  const activeDays = new Set(
    messages.map(m => m.timestamp.toISOString().split("T")[0])
  ).size;

  // 总天数跨度
  const totalDays = Math.max(
    1,
    Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))
  );

  const activeDayRatio = activeDays / totalDays;
  const avgMessagesPerDay = totalMessages / totalDays;

  // 使用经验参考值进行标准化
  // 参考值基于微信聊天的典型范围
  const normMessages = normalize(totalMessages, 0, 5000);
  const normWords = normalize(totalWords, 0, 100000);
  const normActiveDays = Math.min(activeDayRatio, 1);
  const normAvgMessages = normalize(avgMessagesPerDay, 0, 50);

  return 0.25 * normMessages + 0.25 * normWords + 0.30 * normActiveDays + 0.20 * normAvgMessages;
}

/**
 * 3.1.2 互惠平衡度 (Reciprocity Balance)
 * 
 * 理论基础：Granovetter的互惠服务维度，Braun等人关于互惠与关系满意度的研究。
 * 
 * 计算方法：
 * 消息数互惠 = 1 − |我的消息数 − 对方消息数| / (我的消息数 + 对方消息数)
 * 字数互惠 = 1 − |我的总字数 − 对方总字数| / (我的总字数 + 对方总字数)
 * 发起互惠 = 1 − |我的发起数 − 对方发起数| / (我的发起数 + 对方发起数)
 * 互惠平衡度 = (消息数互惠 + 字数互惠 + 发起互惠) / 3
 */
export function calculateReciprocityBalance(
  messages: MessageData[],
  userName: string
): number {
  if (messages.length === 0) return 0.5;

  let userMsgCount = 0, partnerMsgCount = 0;
  let userWordCount = 0, partnerWordCount = 0;

  for (const m of messages) {
    if (m.sender === userName) {
      userMsgCount++;
      userWordCount += m.messageLength;
    } else {
      partnerMsgCount++;
      partnerWordCount += m.messageLength;
    }
  }

  // 计算发起次数
  const silenceThreshold = 2 * 60 * 60 * 1000; // 2小时
  let userInitCount = 0, partnerInitCount = 0;
  for (let i = 0; i < messages.length; i++) {
    const curr = messages[i];
    const prev = messages[i - 1];
    if (!prev || (curr.timestamp.getTime() - prev.timestamp.getTime()) > silenceThreshold) {
      if (curr.sender === userName) userInitCount++;
      else partnerInitCount++;
    }
  }

  const totalMsg = userMsgCount + partnerMsgCount;
  const totalWord = userWordCount + partnerWordCount;
  const totalInit = userInitCount + partnerInitCount;

  const msgReciprocity = totalMsg > 0
    ? 1 - Math.abs(userMsgCount - partnerMsgCount) / totalMsg
    : 0.5;

  const wordReciprocity = totalWord > 0
    ? 1 - Math.abs(userWordCount - partnerWordCount) / totalWord
    : 0.5;

  const initReciprocity = totalInit > 0
    ? 1 - Math.abs(userInitCount - partnerInitCount) / totalInit
    : 0.5;

  return (msgReciprocity + wordReciprocity + initReciprocity) / 3;
}

/**
 * 3.1.3 响应积极度 (Response Engagement Score)
 * 
 * 理论基础：Holtzman等人关于回复频率与关系满意度的研究。
 * 
 * 计算方法：
 * 响应积极度 = w1×标准化(1/平均回复时间) + w2×标准化(回复率) + w3×标准化(回复一致性)
 * 回复一致性 = 1 − (回复时间标准差 / 回复时间均值)
 */
export function calculateResponseEngagement(
  messages: MessageData[],
  userName: string
): number {
  if (messages.length < 2) return 0.5;

  const userResponseTimes: number[] = [];
  const partnerResponseTimes: number[] = [];
  let userShouldReply = 0, userDidReply = 0;
  let partnerShouldReply = 0, partnerDidReply = 0;

  for (let i = 1; i < messages.length; i++) {
    const prev = messages[i - 1];
    const curr = messages[i];
    const timeDiff = (curr.timestamp.getTime() - prev.timestamp.getTime()) / 1000 / 60; // 分钟

    // 只考虑合理范围内的回复（< 24小时）
    if (prev.sender !== curr.sender && timeDiff < 1440) {
      if (curr.sender === userName) {
        userResponseTimes.push(timeDiff);
        userDidReply++;
      } else {
        partnerResponseTimes.push(timeDiff);
        partnerDidReply++;
      }
    }

    // 统计应该回复的次数（对方发了消息，之后有我的消息）
    if (prev.sender !== userName) userShouldReply++;
    if (prev.sender === userName) partnerShouldReply++;
  }

  // 综合双方的响应积极度
  const calcEngagement = (responseTimes: number[], didReply: number, shouldReply: number) => {
    if (responseTimes.length === 0) return 0.5;

    const avgTime = responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length;
    const sd = stdDev(responseTimes);

    // 速度分数：平均回复时间越短越好（30分钟内为满分）
    const speedScore = normalize(1 / (avgTime + 1), 0, 1 / 31);

    // 回复率
    const replyRate = shouldReply > 0 ? Math.min(didReply / shouldReply, 1) : 0.5;

    // 一致性：变异系数的补数
    const consistency = avgTime > 0 ? Math.max(0, 1 - sd / avgTime) : 0.5;

    return 0.35 * speedScore + 0.35 * replyRate + 0.30 * consistency;
  };

  const userEngagement = calcEngagement(userResponseTimes, userDidReply, userShouldReply);
  const partnerEngagement = calcEngagement(partnerResponseTimes, partnerDidReply, partnerShouldReply);

  // 取双方平均
  return (userEngagement + partnerEngagement) / 2;
}

/**
 * 3.1.4 对话节奏同步度 (Conversation Rhythm Sync)
 * 
 * 理论基础：LSM理论，沟通适应理论。
 * 
 * 计算方法：
 * 消息长度同步 = 1 − |avg_len_A − avg_len_B| / (avg_len_A + avg_len_B + ε)
 * 活跃时段同步 = 余弦相似度(A的24小时消息分布, B的24小时消息分布)
 * 回复速度同步 = 1 − |avg_reply_A − avg_reply_B| / (avg_reply_A + avg_reply_B + ε)
 */
export function calculateRhythmSync(
  messages: MessageData[],
  userName: string
): number {
  if (messages.length < 2) return 0.5;

  const userMsgs = messages.filter(m => m.sender === userName);
  const partnerMsgs = messages.filter(m => m.sender !== userName);

  if (userMsgs.length === 0 || partnerMsgs.length === 0) return 0;

  const eps = 0.001;

  // 1. 消息长度同步
  const userAvgLen = userMsgs.reduce((s, m) => s + m.messageLength, 0) / userMsgs.length;
  const partnerAvgLen = partnerMsgs.reduce((s, m) => s + m.messageLength, 0) / partnerMsgs.length;
  const lengthSync = 1 - Math.abs(userAvgLen - partnerAvgLen) / (userAvgLen + partnerAvgLen + eps);

  // 2. 活跃时段同步（24小时分布）
  const userHourDist = new Array(24).fill(0);
  const partnerHourDist = new Array(24).fill(0);
  for (const m of userMsgs) userHourDist[m.timestamp.getHours()]++;
  for (const m of partnerMsgs) partnerHourDist[m.timestamp.getHours()]++;
  const hourSync = cosineSimilarity(userHourDist, partnerHourDist);

  // 3. 回复速度同步
  const userReplyTimes: number[] = [];
  const partnerReplyTimes: number[] = [];
  for (let i = 1; i < messages.length; i++) {
    const prev = messages[i - 1];
    const curr = messages[i];
    if (prev.sender !== curr.sender) {
      const timeDiff = (curr.timestamp.getTime() - prev.timestamp.getTime()) / 1000 / 60;
      if (timeDiff < 1440) { // < 24小时
        if (curr.sender === userName) userReplyTimes.push(timeDiff);
        else partnerReplyTimes.push(timeDiff);
      }
    }
  }

  let replySync = 0.5;
  if (userReplyTimes.length > 0 && partnerReplyTimes.length > 0) {
    const userAvgReply = userReplyTimes.reduce((a, b) => a + b, 0) / userReplyTimes.length;
    const partnerAvgReply = partnerReplyTimes.reduce((a, b) => a + b, 0) / partnerReplyTimes.length;
    replySync = 1 - Math.abs(userAvgReply - partnerAvgReply) / (userAvgReply + partnerAvgReply + eps);
  }

  return (lengthSync + hourSync + replySync) / 3;
}

/**
 * 3.1.5 对话深度指数 (Conversation Depth Index)
 * 
 * 理论基础：Emmers-Sommer关于沟通质量与亲密度的研究。
 * 
 * 计算方法：
 * 平均对话轮次 = 总消息数 / 对话次数（2小时间隔为分界）
 * 平均消息长度 = 总字数 / 总消息数
 * 长对话比例 = 超过10轮的对话数 / 总对话数
 */
export function calculateConversationDepth(
  messages: MessageData[]
): number {
  if (messages.length === 0) return 0;

  const silenceThreshold = 2 * 60 * 60 * 1000; // 2小时

  // 将消息分割为对话
  const conversations: MessageData[][] = [];
  let currentConv: MessageData[] = [];

  for (let i = 0; i < messages.length; i++) {
    const curr = messages[i];
    const prev = messages[i - 1];

    if (prev && (curr.timestamp.getTime() - prev.timestamp.getTime()) > silenceThreshold) {
      if (currentConv.length > 0) {
        conversations.push(currentConv);
      }
      currentConv = [];
    }
    currentConv.push(curr);
  }
  if (currentConv.length > 0) conversations.push(currentConv);

  if (conversations.length === 0) return 0;

  // 平均对话轮次
  const avgTurns = messages.length / conversations.length;

  // 平均消息长度
  const avgMsgLen = messages.reduce((s, m) => s + m.messageLength, 0) / messages.length;

  // 长对话比例（超过10轮）
  const longConvRatio = conversations.filter(c => c.length > 10).length / conversations.length;

  // 标准化
  const normTurns = normalize(avgTurns, 0, 50);       // 50轮为满分
  const normLen = normalize(avgMsgLen, 0, 100);        // 100字为满分
  const normLongRatio = Math.min(longConvRatio, 1);

  return 0.35 * normTurns + 0.35 * normLen + 0.30 * normLongRatio;
}

// ============================================================
// 语义层指标
// ============================================================

/**
 * 3.2.1 情感正负比 (Positivity Ratio)
 * 
 * 理论基础：Gottman的5:1黄金比例。
 * 稳定幸福的关系在日常互动中维持约5:1的正负比例。
 * 
 * 计算方法：
 * 正面消息数 = sentiment > 0.3 的消息数
 * 负面消息数 = sentiment < -0.3 的消息数
 * 情感正负比 = 正面消息数 / max(负面消息数, 1)
 */
export function calculatePositivityRatio(
  messages: MessageData[]
): number {
  const withSentiment = messages.filter(m => m.sentiment !== undefined && m.sentiment !== null);
  if (withSentiment.length === 0) return 5.0; // 默认健康值

  let positive = 0;
  let negative = 0;

  for (const m of withSentiment) {
    if (m.sentiment! > 0.3) positive++;
    else if (m.sentiment! < -0.3) negative++;
  }

  return positive / Math.max(negative, 1);
}

// ============================================================
// 综合层指标
// ============================================================

/**
 * 3.3.1 关系健康指数 (Relationship Health Index, RHI)
 * 
 * 理论基础：Gilbert的多维关系强度模型，Gottman的关系预测模型。
 * 
 * RHI = w1×互惠平衡度 + w2×情感正负比(标准化) + w3×响应积极度 + w4×对话深度 + w5×节奏同步度
 * 权重：w1=0.25, w2=0.25, w3=0.20, w4=0.15, w5=0.15
 */
export function calculateRelationshipHealth(
  behavior: BehaviorMetrics,
  semantic: SemanticMetrics
): number {
  // 将情感正负比标准化到0-1（以5.0为满分阈值）
  const normalizedPositivity = normalize(semantic.positivityRatio, 0, 10);

  return (
    0.25 * behavior.reciprocityBalance +
    0.25 * normalizedPositivity +
    0.20 * behavior.responseEngagement +
    0.15 * behavior.conversationDepth +
    0.15 * behavior.rhythmSync
  );
}

/**
 * 3.3.2 改进版盈亏比 (Improved Profit-Loss Ratio)
 * 
 * 理论基础：社会交换理论，Rusbult的投资模型。
 * 使用净收益差替代比值，避免除法导致的数值不稳定。
 * 
 * 关系收益平衡 = 1 − |我的净收益 − 对方的净收益| / (|我的净收益| + |对方的净收益| + ε)
 */
export function calculateImprovedProfitLoss(
  messages: MessageData[],
  userName: string
): number {
  const userMsgs = messages.filter(m => m.sender === userName);
  const partnerMsgs = messages.filter(m => m.sender !== userName);

  if (userMsgs.length === 0 || partnerMsgs.length === 0) return 0.5;

  const eps = 0.001;

  // 计算每方的正面和负面情感贡献
  const calcContribution = (msgs: MessageData[]) => {
    const withSentiment = msgs.filter(m => m.sentiment !== undefined);
    if (withSentiment.length === 0) return { positive: 0, negative: 0 };

    let positive = 0, negative = 0;
    for (const m of withSentiment) {
      const ev = m.emotionalValue ?? 0.5;
      if (m.sentiment! > 0.3) positive += ev;
      else if (m.sentiment! < -0.3) negative += ev;
    }
    return { positive, negative };
  };

  // 我发出的消息给对方带来的收益
  const userContrib = calcContribution(userMsgs);
  // 对方发出的消息给我带来的收益
  const partnerContrib = calcContribution(partnerMsgs);

  // 我的净收益 = 对方给我的正面 - 对方给我的负面
  const myNetBenefit = partnerContrib.positive - partnerContrib.negative;
  // 对方的净收益 = 我给对方的正面 - 我给对方的负面
  const theirNetBenefit = userContrib.positive - userContrib.negative;

  // 收益平衡度
  const balance = 1 - Math.abs(myNetBenefit - theirNetBenefit) /
    (Math.abs(myNetBenefit) + Math.abs(theirNetBenefit) + eps);

  return Math.max(0, Math.min(1, balance));
}

/**
 * 3.3.3 关系趋势指标 (Relationship Trend Indicators)
 * 
 * 理论基础：Knapp的关系发展阶段模型，时间序列分析方法。
 * 
 * 短期趋势 = 7日移动平均线斜率
 * 中期趋势 = 30日移动平均线斜率
 * 波动率 = 好感度的30日滚动标准差
 */
export function calculateTrendData(
  klineData: Array<{ date: string; close: number }>
): TrendData {
  if (klineData.length < 3) {
    return {
      shortTermTrend: 0,
      midTermTrend: 0,
      trendConsistency: true,
      volatility: 0,
      stage: "数据不足",
      stageDescription: "需要更多数据才能判断关系趋势",
    };
  }

  const closes = klineData.map(d => d.close);

  // 计算移动平均线
  const movingAvg = (data: number[], window: number): number[] => {
    const result: number[] = [];
    for (let i = 0; i < data.length; i++) {
      const start = Math.max(0, i - window + 1);
      const slice = data.slice(start, i + 1);
      result.push(slice.reduce((a, b) => a + b, 0) / slice.length);
    }
    return result;
  };

  // 计算斜率（线性回归）
  const calcSlope = (data: number[]): number => {
    if (data.length < 2) return 0;
    const n = data.length;
    const recent = data.slice(-Math.min(n, 7)); // 取最近的数据
    const xMean = (recent.length - 1) / 2;
    const yMean = recent.reduce((a, b) => a + b, 0) / recent.length;
    let numerator = 0, denominator = 0;
    for (let i = 0; i < recent.length; i++) {
      numerator += (i - xMean) * (recent[i] - yMean);
      denominator += (i - xMean) ** 2;
    }
    return denominator === 0 ? 0 : numerator / denominator;
  };

  const ma7 = movingAvg(closes, 7);
  const ma30 = movingAvg(closes, 30);

  const shortTermTrend = calcSlope(ma7);
  const midTermTrend = calcSlope(ma30);
  const trendConsistency = (shortTermTrend >= 0) === (midTermTrend >= 0);

  // 波动率：最近30天的标准差
  const recentCloses = closes.slice(-30);
  const volatility = stdDev(recentCloses);

  // 关系阶段判断
  const trendThreshold = 0.005;
  const volThreshold = 0.15;

  const shortUp = shortTermTrend > trendThreshold;
  const shortDown = shortTermTrend < -trendThreshold;
  const midUp = midTermTrend > trendThreshold;
  const midDown = midTermTrend < -trendThreshold;
  const highVol = volatility > volThreshold;

  let stage: string;
  let stageDescription: string;

  if (shortUp && midUp && !highVol) {
    stage = "稳定升温期";
    stageDescription = "关系持续向好发展，双方互动质量稳步提升";
  } else if (shortUp && midUp && highVol) {
    stage = "快速升温期";
    stageDescription = "关系快速升温中，但波动较大，可能不太稳定";
  } else if (!shortUp && !shortDown && !midUp && !midDown && !highVol) {
    stage = "稳定期";
    stageDescription = "关系处于平稳状态，互动模式较为固定";
  } else if (shortDown && !midDown && highVol) {
    stage = "波动期";
    stageDescription = "近期出现波动，但整体趋势尚可，建议关注";
  } else if (shortDown && midDown && !highVol) {
    stage = "持续降温期";
    stageDescription = "关系呈现持续降温趋势，建议积极改善互动";
  } else if (shortDown && midDown && highVol) {
    stage = "危机期";
    stageDescription = "关系面临较大挑战，波动剧烈且持续下降";
  } else if (shortUp && !midUp) {
    stage = "回暖期";
    stageDescription = "近期有所好转，但中期趋势尚未确认";
  } else {
    stage = "过渡期";
    stageDescription = "关系正在经历变化，趋势尚不明朗";
  }

  return {
    shortTermTrend,
    midTermTrend,
    trendConsistency,
    volatility,
    stage,
    stageDescription,
  };
}

// ============================================================
// 主计算函数
// ============================================================

/**
 * 计算所有指标
 */
export function calculateAllMetrics(
  messages: MessageData[],
  userName: string,
  startDate: Date,
  endDate: Date,
  klineData: Array<{ date: string; close: number }>
): AllMetrics {
  // 行为层
  const behavior: BehaviorMetrics = {
    interactionIntensity: calculateInteractionIntensity(messages, startDate, endDate),
    reciprocityBalance: calculateReciprocityBalance(messages, userName),
    responseEngagement: calculateResponseEngagement(messages, userName),
    conversationDepth: calculateConversationDepth(messages),
    rhythmSync: calculateRhythmSync(messages, userName),
  };

  // 语义层
  const semantic: SemanticMetrics = {
    positivityRatio: calculatePositivityRatio(messages),
  };

  // 综合层
  const composite: CompositeMetrics = {
    relationshipHealth: calculateRelationshipHealth(behavior, semantic),
    improvedProfitLoss: calculateImprovedProfitLoss(messages, userName),
    trendData: calculateTrendData(klineData),
  };

  return { behavior, semantic, composite };
}
