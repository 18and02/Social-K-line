import { describe, it, expect } from 'vitest';
import { parseChatRecord } from './chatParser';
import fs from 'fs';

describe('大文件解析测试', () => {
  it('应该能够解析16万行的大文件', () => {
    const filePath = '/home/ubuntu/upload/ykx（了.txt';
    
    // 检查文件是否存在
    if (!fs.existsSync(filePath)) {
      console.log('测试文件不存在，跳过测试');
      return;
    }
    
    const content = fs.readFileSync(filePath, 'utf-8');
    console.log('文件大小:', content.length, 'bytes');
    console.log('文件行数:', content.split('\n').length);
    
    const startTime = Date.now();
    const result = parseChatRecord(content, 'ykx（了.txt');
    const endTime = Date.now();
    
    console.log('解析完成！');
    console.log('消息数量:', result.messages.length);
    console.log('参与者:', result.participants);
    console.log('开始时间:', result.startDate);
    console.log('结束时间:', result.endDate);
    console.log('解析耗时:', (endTime - startTime) / 1000, '秒');
    
    expect(result.messages.length).toBeGreaterThan(0);
    expect(result.participants.length).toBeGreaterThan(0);
  }, 60000); // 60秒超时
});
