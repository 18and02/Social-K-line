import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useState, useMemo } from "react";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { Heart, Loader2, ArrowLeft, TrendingUp, MessageSquare, Calendar, Sparkles, BarChart3, Share2, Check, Copy } from "lucide-react";
import { Link, useParams } from "wouter";
import { ComposedChart, Line, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine } from "recharts";
import { Streamdown } from "streamdown";
import { EmotionalValueTrendChart } from "@/components/EmotionalValueTrendChart";
import { ShareButton } from "@/components/ShareButton";
import { RelationshipRadar } from "@/components/RelationshipRadar";
import { RelationshipTrend } from "@/components/RelationshipTrend";

type TimeRange = 'all' | 'week' | 'month' | 'quarter';

export default function AnalysisDetail() {
  const { id } = useParams<{ id: string }>();
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);
  const [timeRange, setTimeRange] = useState<TimeRange>('all');

  const { data, isLoading } = trpc.analysis.getDetail.useQuery(
    { id: parseInt(id) },
    { enabled: isAuthenticated && !!id }
  );

  const { data: eventSummaryData, isLoading: summaryLoading } = trpc.analysis.getEventSummary.useQuery(
    { analysisId: parseInt(id), eventId: selectedEventId! },
    { enabled: !!selectedEventId && isAuthenticated }
  );

  // 根据时间范围过滤数据 - 必须在所有条件return之前调用Hooks
  const getTimeRangeFilter = (range: TimeRange): Date | null => {
    if (range === 'all') return null;
    const now = new Date();
    const daysMap = { week: 7, month: 30, quarter: 90 };
    const days = daysMap[range];
    return new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  };

  const filteredKlineData = useMemo(() => {
    if (!data?.result?.klineData) return [];
    const filterDate = getTimeRangeFilter(timeRange);
    if (!filterDate) return data.result.klineData;
    return (data.result.klineData as any[]).filter((d: any) => new Date(d.date) >= filterDate);
  }, [data?.result?.klineData, timeRange]);

  const filteredEvents = useMemo(() => {
    if (!data?.events) return [];
    const filterDate = getTimeRangeFilter(timeRange);
    if (!filterDate) return data.events;
    return data.events.filter(e => new Date(e.eventDate) >= filterDate);
  }, [data?.events, timeRange]);

  // 重新计算统计数据
  const filteredStats = useMemo(() => {
    if (!data?.result || (filteredKlineData as any[]).length === 0) return data?.result;
    
    const klineArray = filteredKlineData as any[];
    const totalMessages = klineArray.reduce((sum: number, d: any) => sum + (d.messageCount || 0), 0);
    const avgAffection = klineArray.reduce((sum: number, d: any) => sum + (d.close || 0), 0) / klineArray.length;
    const avgUserInvestment = klineArray.reduce((sum: number, d: any) => sum + (d.userInvestment || 0), 0) / klineArray.length;
    const avgPartnerInvestment = klineArray.reduce((sum: number, d: any) => sum + (d.partnerInvestment || 0), 0) / klineArray.length;
    
    return {
      ...data.result,
      totalMessages,
      overallAffection: avgAffection,
      userInvestment: avgUserInvestment,
      partnerInvestment: avgPartnerInvestment,
    };
  }, [data?.result, filteredKlineData]);

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 via-blue-50 to-indigo-50">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>需要登录</CardTitle>
            <CardDescription>请先登录以查看分析详情</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button asChild className="w-full">
              <a href={getLoginUrl()}>登录</a>
            </Button>
            <Link href="/">
              <Button variant="outline" className="w-full">返回首页</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!data || !data.analysis) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 via-blue-50 to-indigo-50">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>未找到分析记录</CardTitle>
            <CardDescription>该分析记录不存在或您没有访问权限</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/dashboard">
              <Button className="w-full">返回列表</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { analysis, result, events } = data;

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-indigo-50">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container py-4 flex items-center gap-4">
          <Link href="/dashboard">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div className="flex-1">
            <h1 className="text-xl font-bold">{analysis.title}</h1>
            {analysis.chatPartnerName && (
              <p className="text-sm text-muted-foreground">与 {analysis.chatPartnerName} 的对话</p>
            )}
          </div>
          <Badge variant="default" className="bg-green-500">已完成</Badge>
          <ShareButton analysisId={analysis.id} />
        </div>
      </header>

      {/* Content */}
      <main className="container py-8 space-y-6">
        {/* Overview Stats */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">关系健康指数</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <Heart className="w-5 h-5 text-primary" />
                <span className="text-2xl font-bold">
                  {((result?.relationshipHealth ?? result?.overallAffection ?? 0) * 100).toFixed(0)}
                </span>
                <span className="text-sm text-muted-foreground">/100</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">情感正负比</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary" />
                <span className="text-2xl font-bold">
                  {(result?.positivityRatio ?? 5).toFixed(1)}
                </span>
                <span className="text-sm text-muted-foreground">: 1</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">消息总数</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-primary" />
                <span className="text-2xl font-bold">{analysis.totalMessages ?? 0}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">对话天数</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-primary" />
                <span className="text-2xl font-bold">
                  {analysis.startDate && analysis.endDate
                    ? Math.ceil((new Date(analysis.endDate).getTime() - new Date(analysis.startDate).getTime()) / (1000 * 60 * 60 * 24))
                    : 0}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* 时间筛选 */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">时间范围筛选</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2">
              <Button 
                variant={timeRange === 'all' ? 'default' : 'outline'} 
                size="sm"
                onClick={() => setTimeRange('all')}
              >
                全部
              </Button>
              <Button 
                variant={timeRange === 'week' ? 'default' : 'outline'} 
                size="sm"
                onClick={() => setTimeRange('week')}
              >
                最近一周
              </Button>
              <Button 
                variant={timeRange === 'month' ? 'default' : 'outline'} 
                size="sm"
                onClick={() => setTimeRange('month')}
              >
                最近一个月
              </Button>
              <Button 
                variant={timeRange === 'quarter' ? 'default' : 'outline'} 
                size="sm"
                onClick={() => setTimeRange('quarter')}
              >
                最近三个月
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Main Content Tabs */}
        <Tabs defaultValue="kline" className="space-y-6">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="radar">关系雷达</TabsTrigger>
            <TabsTrigger value="kline">交际K线图</TabsTrigger>
            <TabsTrigger value="stats">数据统计</TabsTrigger>
            <TabsTrigger value="events">特殊事件</TabsTrigger>
            <TabsTrigger value="advice">AI建议</TabsTrigger>
          </TabsList>

          {/* 关系雷达图 + 综合指标 */}
          <TabsContent value="radar" className="space-y-6">
            <RelationshipRadar
              metrics={{
                interactionIntensity: result?.interactionIntensity,
                reciprocityBalance: result?.reciprocityBalance,
                responseEngagement: result?.responseEngagement,
                conversationDepth: result?.conversationDepth,
                rhythmSync: result?.rhythmSync,
                positivityRatio: result?.positivityRatio,
              }}
              description="基于Gilbert关系强度模型、6个维度全面评估关系质量"
            />

            <RelationshipTrend
              trendData={result?.trendData as any}
              relationshipHealth={result?.relationshipHealth ?? 0}
              positivityRatio={result?.positivityRatio ?? 5}
              improvedProfitLoss={result?.improvedProfitLoss ?? 0.5}
            />
          </TabsContent>

          {/* K线图 */}
          <TabsContent value="kline" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>好感度K线图</CardTitle>
                <CardDescription>展示好感度随时间的变化趋势</CardDescription>
              </CardHeader>
              <CardContent>
                {filteredKlineData && Array.isArray(filteredKlineData) && filteredKlineData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={400}>
                    <ComposedChart data={filteredKlineData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis yAxisId="left" domain={[0, 1]} />
                      <YAxis yAxisId="right" orientation="right" />
                      <Tooltip />
                      <Legend />
                      <Bar yAxisId="right" dataKey="messageCount" fill="#8884d8" name="消息数量" opacity={0.3} />
                      <Line yAxisId="left" type="monotone" dataKey="high" stroke="#82ca9d" name="最高好感度" />
                      <Line yAxisId="left" type="monotone" dataKey="low" stroke="#ff7c7c" name="最低好感度" />
                      <Line yAxisId="left" type="monotone" dataKey="close" stroke="#8b5cf6" strokeWidth={2} name="收盘好感度" />
                      <ReferenceLine yAxisId="left" y={0.5} stroke="#999" strokeDasharray="3 3" />
                    </ComposedChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[400px] flex items-center justify-center text-muted-foreground">
                    暂无K线数据
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>投入成本对比</CardTitle>
                <CardDescription>双方的投入成本随时间的变化</CardDescription>
              </CardHeader>
              <CardContent>
                {filteredKlineData && Array.isArray(filteredKlineData) && filteredKlineData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <ComposedChart data={filteredKlineData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis domain={[0, 1]} />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey="userInvestment" stroke="#8b5cf6" name="我的投入" />
                      <Line type="monotone" dataKey="partnerInvestment" stroke="#3b82f6" name="对方投入" />
                      <ReferenceLine y={0.5} stroke="#999" strokeDasharray="3 3" />
                    </ComposedChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                    暂无投入数据
                  </div>
                )}
              </CardContent>
            </Card>

            {/* 情绪价值趋势图 */}
            {filteredKlineData && Array.isArray(filteredKlineData) && filteredKlineData.length > 0 && (
              <EmotionalValueTrendChart 
                data={filteredKlineData}
              />
            )}
          </TabsContent>

          {/* 数据统计 */}
          <TabsContent value="stats" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="w-5 h-5" />
                    投入分析
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">我的投入</span>
                      <span className="font-medium">{((filteredStats?.userInvestment ?? 0) * 100).toFixed(1)}%</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">对方投入</span>
                      <span className="font-medium">{((filteredStats?.partnerInvestment ?? 0) * 100).toFixed(1)}%</span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">我的消息数</span>
                      <span className="font-medium">{filteredStats?.userMessageCount ?? 0}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">对方消息数</span>
                      <span className="font-medium">{filteredStats?.partnerMessageCount ?? 0}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5" />
                    互动分析
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">我的主动发起</span>
                      <span className="font-medium">{result?.userInitiativeCount ?? 0} 次</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">对方主动发起</span>
                      <span className="font-medium">{result?.partnerInitiativeCount ?? 0} 次</span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">我的平均响应时间</span>
                      <span className="font-medium">{(result?.userAvgResponseTime ?? 0).toFixed(1)} 分钟</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">对方平均响应时间</span>
                      <span className="font-medium">{(result?.partnerAvgResponseTime ?? 0).toFixed(1)} 分钟</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Heart className="w-5 h-5" />
                    情绪价值
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-muted-foreground">整体情绪价值</span>
                      <span className={`font-medium text-lg ${
                        (result?.userEmotionalValue ?? 0) > 0.1 ? 'text-green-600' :
                        (result?.userEmotionalValue ?? 0) < -0.1 ? 'text-red-600' :
                        'text-gray-600'
                      }`}>
                        {(result?.userEmotionalValue ?? 0) > 0 ? '+' : ''}{(result?.userEmotionalValue ?? 0).toFixed(2)}
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground mt-2 space-y-1">
                      <p>• +1.0：对方情感付出远超你</p>
                      <p>• 0.0：双方情感付出平衡</p>
                      <p>• -1.0：你的情感付出远超对方</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5" />
                    盈亏分析
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">投入产出比</span>
                      <span className="font-medium text-lg">{(result?.profitLossRatio ?? 0).toFixed(2)}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {(result?.profitLossRatio ?? 0) > 1
                        ? "获得的情绪价值大于投入成本，关系较为平衡"
                        : "投入成本大于获得的情绪价值，可能需要调整"}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* 特殊事件 */}
          <TabsContent value="events" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>特殊事件时间线</CardTitle>
                <CardDescription>重要对话、情绪转折点等关键时刻</CardDescription>
              </CardHeader>
              <CardContent>
                {filteredEvents && filteredEvents.length > 0 ? (
                  <div className="space-y-4">
                    {filteredEvents.map((event, index) => (
                      <div 
                        key={index} 
                        className="flex gap-4 pb-4 border-b last:border-0 cursor-pointer hover:bg-accent/50 rounded-lg p-3 -m-3 transition-colors"
                        onClick={() => setSelectedEventId(event.id)}
                      >
                        <div className="flex-shrink-0">
                          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                            <Sparkles className="w-5 h-5 text-primary" />
                          </div>
                        </div>
                        <div className="flex-1 space-y-1">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline">{getEventTypeLabel(event.eventType)}</Badge>
                            <span className="text-sm text-muted-foreground">
                              {new Date(event.eventDate).toLocaleString()}
                            </span>
                          </div>
                          <p className="text-sm">{event.description}</p>
                          <p className="text-xs text-muted-foreground mt-1">点击查看对话摘要</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    暂无特殊事件
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* AI建议 */}
          <TabsContent value="advice" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5" />
                  AI交际建议
                </CardTitle>
                <CardDescription>基于分析结果生成的个性化建议</CardDescription>
              </CardHeader>
              <CardContent>
                {result?.aiAdvice ? (
                  <div className="prose prose-sm max-w-none">
                    <Streamdown>{result.aiAdvice}</Streamdown>
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    暂无AI建议
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      {/* 对话摘要弹窗 */}
      <Dialog open={!!selectedEventId} onOpenChange={(open) => !open && setSelectedEventId(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>关键对话摘要</DialogTitle>
            <DialogDescription>
              {eventSummaryData?.event && (
                <div className="flex items-center gap-2 mt-2">
                  <Badge variant="outline">{getEventTypeLabel(eventSummaryData.event.eventType)}</Badge>
                  <span className="text-sm">
                    {new Date(eventSummaryData.event.eventDate).toLocaleString()}
                  </span>
                </div>
              )}
            </DialogDescription>
          </DialogHeader>

          {summaryLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : eventSummaryData ? (
            <div className="space-y-6">
              {/* AI生成的摘要 */}
              <div className="space-y-2">
                <h4 className="font-semibold text-sm flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-primary" />
                  AI分析摘要
                </h4>
                <div className="bg-accent/50 rounded-lg p-4">
                  <Streamdown>{eventSummaryData.summary}</Streamdown>
                </div>
              </div>

              {/* 相关对话 */}
              <div className="space-y-2">
                <h4 className="font-semibold text-sm flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-primary" />
                  相关对话
                </h4>
                <div className="space-y-3">
                  {eventSummaryData.messages.map((msg) => (
                    <div key={msg.id} className="border-l-2 border-primary/30 pl-3 py-1">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                        <span className="font-medium">{msg.sender}</span>
                        <span>{new Date(msg.timestamp).toLocaleString()}</span>
                      </div>
                      <p className="text-sm">{msg.content}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              无法加载对话摘要
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function getEventTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    important_conversation: "重要对话",
    emotional_turning_point: "情绪转折",
    long_silence: "长时间沉默",
    high_affection: "高好感度",
    low_affection: "低好感度",
    conflict: "冲突",
    reconciliation: "和解",
  };
  return labels[type] || type;
}
