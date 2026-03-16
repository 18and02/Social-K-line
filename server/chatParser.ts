/**
 * 微信聊天记录解析器
 * 支持WeFlow导出的txt和json格式
 */

export interface ParsedMessage {
  sender: string;
  content: string;
  timestamp: Date;
  messageLength: number;
}

export interface ParseResult {
  messages: ParsedMessage[];
  participants: string[];
  startDate: Date;
  endDate: Date;
}

/**
 * 解析WeFlow导出的txt格式聊天记录
 * 格式示例：
 * 2024-10-10 23:01:16 '🐟T（事不过三有'
 * 我通过了你的朋友验证请求，现在我们可以开始聊天了
 * 
 * 2024-10-10 23:03:11 '我'
 * [其他消息]
 */
function parseTxtFormat(content: string): ParseResult {
  const lines = content.split('\n');
  const messages: ParsedMessage[] = [];
  const participantSet = new Set<string>();
  
  let currentMessage: Partial<ParsedMessage> | null = null;
  // 匹配格式：2024-10-10 23:01:16 '发送者名称'
  const messagePattern = /^(\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}:\d{2})\s+'(.+?)'$/;
  
  for (const line of lines) {
    const trimmedLine = line.trim();
    
    // 尝试匹配消息头（时间戳 + 发送者）
    const match = trimmedLine.match(messagePattern);
    
    if (match) {
      // 保存上一条消息
      if (currentMessage && currentMessage.sender && currentMessage.content) {
        const content = currentMessage.content.trim();
        // 过滤掉空消息和纯[其他消息]的消息
        if (content && content !== '[其他消息]') {
          messages.push({
            sender: currentMessage.sender,
            content: content,
            timestamp: currentMessage.timestamp!,
            messageLength: content.length,
          });
          participantSet.add(currentMessage.sender);
        }
      }
      
      // 开始新消息
      const [, timestampStr, sender] = match;
      currentMessage = {
        timestamp: new Date(timestampStr),
        sender: sender,
        content: '',
      };
    } else if (currentMessage && trimmedLine) {
      // 消息内容（可能多行）
      currentMessage.content = (currentMessage.content || '') + trimmedLine + '\n';
    }
  }
  
  // 保存最后一条消息
  if (currentMessage && currentMessage.sender && currentMessage.content) {
    const content = currentMessage.content.trim();
    if (content && content !== '[其他消息]') {
      messages.push({
        sender: currentMessage.sender,
        content: content,
        timestamp: currentMessage.timestamp!,
        messageLength: content.length,
      });
      participantSet.add(currentMessage.sender);
    }
  }
  
  if (messages.length === 0) {
    throw new Error('未能解析出任何有效消息，请检查文件格式');
  }
  
  const timestamps = messages.map(m => m.timestamp.getTime());
  
  return {
    messages,
    participants: Array.from(participantSet),
    startDate: new Date(Math.min(...timestamps)),
    endDate: new Date(Math.max(...timestamps)),
  };
}

/**
 * 解析WeFlow导出的JSON格式聊天记录
 * 格式示例：
 * {
 *   "weflow": { ... },
 *   "session": { ... },
 *   "messages": [
 *     {
 *       "createTime": 1728572476,
 *       "formattedTime": "2024-10-10 23:01:16",
 *       "content": "你好",
 *       "isSend": 0,
 *       "senderDisplayName": "张三",
 *       "type": "文本消息"
 *     }
 *   ]
 * }
 */
function parseJsonFormat(content: string): ParseResult {
  try {
    const data = JSON.parse(content);
    
    // 检查是否是WeFlow格式
    if (data.weflow && data.messages && Array.isArray(data.messages)) {
      return parseWeFlowFormat(data);
    }
    
    // 兼容旧的简单JSON格式
    if (data.messages && Array.isArray(data.messages)) {
      return parseSimpleJsonFormat(data);
    }
    
    throw new Error('JSON格式错误：无法识别的格式');
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(`JSON解析失败: ${error.message}`);
    }
    throw error;
  }
}

/**
 * 解析WeFlow格式的JSON
 */
function parseWeFlowFormat(data: any): ParseResult {
  const messages: ParsedMessage[] = [];
  const participantSet = new Set<string>();
  
  // 获取当前用户名称（从session中获取，如果没有则使用"我"）
  const currentUserName = "我";
  
  for (const msg of data.messages) {
    // 只处理文本消息
    if (msg.type !== "文本消息" && msg.localType !== 1) {
      continue;
    }
    
    if (!msg.content || !msg.createTime) {
      continue;
    }
    
    // 确定发送者
    let sender: string;
    if (msg.isSend === 1) {
      // 我发送的消息
      sender = currentUserName;
    } else {
      // 对方发送的消息
      sender = msg.senderDisplayName || data.session?.displayName || "对方";
    }
    
    const content = String(msg.content).trim();
    
    // 跳过空消息和特殊标记
    if (!content || content === '[其他消息]' || content.startsWith('[') && content.endsWith(']')) {
      continue;
    }
    
    const parsedMsg: ParsedMessage = {
      sender: sender,
      content: content,
      timestamp: new Date(msg.createTime * 1000), // Unix时间戳转换为毫秒
      messageLength: content.length,
    };
    
    messages.push(parsedMsg);
    participantSet.add(sender);
  }
  
  if (messages.length === 0) {
    throw new Error('未能解析出任何有效文本消息');
  }
  
  const timestamps = messages.map(m => m.timestamp.getTime());
  
  return {
    messages,
    participants: Array.from(participantSet),
    startDate: new Date(Math.min(...timestamps)),
    endDate: new Date(Math.max(...timestamps)),
  };
}

/**
 * 解析简单JSON格式（兼容旧格式）
 */
function parseSimpleJsonFormat(data: any): ParseResult {
  const messages: ParsedMessage[] = [];
  const participantSet = new Set<string>();
  
  for (const msg of data.messages) {
    if (!msg.sender || !msg.content || !msg.timestamp) {
      continue;
    }
    
    const parsedMsg: ParsedMessage = {
      sender: String(msg.sender).trim(),
      content: String(msg.content).trim(),
      timestamp: new Date(msg.timestamp),
      messageLength: String(msg.content).trim().length,
    };
    
    if (isNaN(parsedMsg.timestamp.getTime())) {
      continue;
    }
    
    messages.push(parsedMsg);
    participantSet.add(parsedMsg.sender);
  }
  
  if (messages.length === 0) {
    throw new Error('未能解析出任何有效消息');
  }
  
  const timestamps = messages.map(m => m.timestamp.getTime());
  
  return {
    messages,
    participants: Array.from(participantSet),
    startDate: new Date(Math.min(...timestamps)),
    endDate: new Date(Math.max(...timestamps)),
  };
}

/**
 * 主解析函数，自动识别格式
 */
export function parseChatRecord(content: string, fileName: string): ParseResult {
  const trimmedContent = content.trim();
  
  if (!trimmedContent) {
    throw new Error('文件内容为空');
  }
  
  // 根据文件扩展名或内容判断格式
  const isJson = fileName.toLowerCase().endsWith('.json') || trimmedContent.startsWith('{') || trimmedContent.startsWith('[');
  
  try {
    if (isJson) {
      return parseJsonFormat(trimmedContent);
    } else {
      return parseTxtFormat(trimmedContent);
    }
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(`聊天记录解析失败: ${error.message}`);
    }
    throw error;
  }
}

/**
 * 验证文件格式和大小
 */
export function validateChatFile(fileName: string, fileSize: number): { valid: boolean; error?: string } {
  const maxSize = 16 * 1024 * 1024; // 16MB
  const allowedExtensions = ['.txt', '.json'];
  
  const ext = fileName.toLowerCase().substring(fileName.lastIndexOf('.'));
  
  if (!allowedExtensions.includes(ext)) {
    return {
      valid: false,
      error: '不支持的文件格式，请上传.txt或.json文件',
    };
  }
  
  if (fileSize > maxSize) {
    return {
      valid: false,
      error: `文件大小超过限制（最大16MB），当前文件大小: ${(fileSize / 1024 / 1024).toFixed(2)}MB`,
    };
  }
  
  return { valid: true };
}
