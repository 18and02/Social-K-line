import { describe, expect, it } from "vitest";
import { parseChatRecord, validateChatFile } from "./chatParser";

describe("chatParser", () => {
  describe("validateChatFile", () => {
    it("应该接受有效的txt文件", () => {
      const result = validateChatFile("chat.txt", 1024);
      expect(result.valid).toBe(true);
    });

    it("应该接受有效的json文件", () => {
      const result = validateChatFile("chat.json", 1024);
      expect(result.valid).toBe(true);
    });

    it("应该拒绝不支持的文件格式", () => {
      const result = validateChatFile("chat.pdf", 1024);
      expect(result.valid).toBe(false);
      expect(result.error).toContain("不支持的文件格式");
    });

    it("应该拒绝超过大小限制的文件", () => {
      const result = validateChatFile("chat.txt", 20 * 1024 * 1024);
      expect(result.valid).toBe(false);
      expect(result.error).toContain("文件大小超过限制");
    });
  });

  describe("parseChatRecord - WeFlow TXT格式", () => {
    it("应该正确解析WeFlow导出的txt格式", () => {
      const content = `2024-10-10 23:01:16 '🐟T（事不过三有'
我通过了你的朋友验证请求，现在我们可以开始聊天了

2024-10-10 23:03:11 '🐟T（事不过三有'
你好！

2024-10-10 23:03:44 '我'
[其他消息]

2024-10-10 23:04:05 '🐟T（事不过三有'
你有遊戲基礎嗎

2024-10-10 23:04:31 '我'
没有[苦涩]`;

      const result = parseChatRecord(content, "chat.txt");

      expect(result.messages.length).toBeGreaterThan(0);
      expect(result.participants).toContain("🐟T（事不过三有");
      expect(result.participants).toContain("我");
      expect(result.messages[0].sender).toBe("🐟T（事不过三有");
      expect(result.messages[0].content).toContain("我通过了你的朋友验证请求");
    });

    it("应该过滤掉[其他消息]标记", () => {
      const content = `2024-10-10 23:01:16 '张三'
正常消息

2024-10-10 23:02:00 '李四'
[其他消息]

2024-10-10 23:03:00 '张三'
另一条正常消息`;

      const result = parseChatRecord(content, "chat.txt");

      expect(result.messages).toHaveLength(2);
      expect(result.messages[0].content).toBe("正常消息");
      expect(result.messages[1].content).toBe("另一条正常消息");
    });

    it("应该处理多行消息内容", () => {
      const content = `2024-10-10 23:01:16 '张三'
第一行
第二行
第三行

2024-10-10 23:02:00 '李四'
收到`;

      const result = parseChatRecord(content, "chat.txt");

      expect(result.messages).toHaveLength(2);
      expect(result.messages[0].content).toContain("第一行");
      expect(result.messages[0].content).toContain("第二行");
      expect(result.messages[0].content).toContain("第三行");
    });
  });

  describe("parseChatRecord - WeFlow JSON格式", () => {
    it("应该正确解析WeFlow导出的json格式", () => {
      const content = JSON.stringify({
        weflow: {
          version: "1.0.3",
          exportedAt: 1771063994,
          generator: "WeFlow"
        },
        session: {
          wxid: "wxid_test",
          nickname: "测试用户",
          displayName: "张三",
          type: "私聊"
        },
        messages: [
          {
            localId: 1,
            createTime: 1728572476,
            formattedTime: "2024-10-10 23:01:16",
            type: "文本消息",
            localType: 1,
            content: "你好",
            isSend: 0,
            senderDisplayName: "张三"
          },
          {
            localId: 2,
            createTime: 1728572500,
            formattedTime: "2024-10-10 23:01:40",
            type: "文本消息",
            localType: 1,
            content: "你好啊",
            isSend: 1,
            senderDisplayName: "我"
          }
        ]
      });

      const result = parseChatRecord(content, "chat.json");

      expect(result.messages).toHaveLength(2);
      expect(result.participants).toContain("张三");
      expect(result.participants).toContain("我");
      expect(result.messages[0].sender).toBe("张三");
      expect(result.messages[0].content).toBe("你好");
      expect(result.messages[1].sender).toBe("我");
      expect(result.messages[1].content).toBe("你好啊");
    });

    it("应该跳过非文本消息", () => {
      const content = JSON.stringify({
        weflow: { version: "1.0.3" },
        session: { displayName: "张三" },
        messages: [
          {
            createTime: 1728572476,
            type: "文本消息",
            localType: 1,
            content: "文本消息",
            isSend: 0,
            senderDisplayName: "张三"
          },
          {
            createTime: 1728572480,
            type: "动画表情",
            localType: 47,
            content: "[动画表情]",
            isSend: 1,
            senderDisplayName: "我"
          },
          {
            createTime: 1728572490,
            type: "文本消息",
            localType: 1,
            content: "另一条文本",
            isSend: 0,
            senderDisplayName: "张三"
          }
        ]
      });

      const result = parseChatRecord(content, "chat.json");

      expect(result.messages).toHaveLength(2);
      expect(result.messages[0].content).toBe("文本消息");
      expect(result.messages[1].content).toBe("另一条文本");
    });
  });

  describe("parseChatRecord - 简单JSON格式（兼容）", () => {
    it("应该兼容旧的简单json格式", () => {
      const content = JSON.stringify({
        messages: [
          {
            sender: "张三",
            content: "你好",
            timestamp: "2024-01-15T14:30:25.000Z",
          },
          {
            sender: "李四",
            content: "你好啊",
            timestamp: "2024-01-15T14:31:10.000Z",
          },
        ],
      });

      const result = parseChatRecord(content, "chat.json");

      expect(result.messages).toHaveLength(2);
      expect(result.participants).toContain("张三");
      expect(result.participants).toContain("李四");
      expect(result.messages[0].sender).toBe("张三");
      expect(result.messages[0].content).toBe("你好");
    });
  });

  describe("parseChatRecord - 错误处理", () => {
    it("应该在内容为空时抛出错误", () => {
      expect(() => parseChatRecord("", "chat.txt")).toThrow("文件内容为空");
    });

    it("应该在无法解析出消息时抛出错误", () => {
      expect(() => parseChatRecord("这是一些无效的内容", "chat.txt")).toThrow("未能解析出任何有效消息");
    });

    it("应该在JSON格式错误时抛出错误", () => {
      expect(() => parseChatRecord("{invalid json", "chat.json")).toThrow("JSON解析失败");
    });
  });
});
