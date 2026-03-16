import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { trpc } from "@/lib/trpc";
import { Heart, Loader2, TrendingUp, MessageSquare, Calendar, BarChart3, AlertCircle } from "lucide-react";
import { Link, useParams } from "wouter";
import { ComposedChart, Line, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine } from "recharts";
import { EmotionalValueTrendChart } from "@/components/EmotionalValueTrendChart";

export default function SharedAnalysis() {
  const { token } = useParams<{ token: string }>();

  const { data, isLoading, error } = trpc.analysis.getSharedAnalysis.useQuery(
    { shareToken: token },
    { enabled: !!token }
  );

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 via-blue-50 to-indigo-50">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-destructive" />
              分享链接无效或已过期
            </CardTitle>
            <CardDescription>
              {error?.message || "该分享链接不存在、已过期或已被删除"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/">
              <Button className="w-full">返回首页</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { analysis, result, klineData } = data;

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-indigo-50">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container py-4 flex items-center gap-4">
          <div className="flex-1">
            <h1 className="text-xl font-bold">{analysis.title}</h1>
            {analysis.chatPartnerName && (
              <p className="text-sm text-muted-foreground">与 {analysis.chatPartnerName} 的对话</p>
            )}
          </div>
          <Badge variant="secondary">公开分享</Badge>
          <Link href="/">
            <Button variant="outline" size="sm">创建我的分析</Button>
          </Link>
        </div>
      </header>

      {/* Content */}
      <main className="container py-8 space-y-6">
        {/* Overview Stats */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">整体好感度</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <Heart className="w-5 h-5 text-primary" />
                <span className="text-2xl font-bold">
                  {((result?.overallAffection ?? 0) * 100).toFixed(1)}%
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">盈亏比</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary" />
                <span className="text-2xl font-bold">
                  {(result?.profitLossRatio ?? 0).toFixed(2)}
                </span>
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

        {/* Main Content Tabs */}
        <Tabs defaultValue="kline" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="kline">交际K线图</TabsTrigger>
            <TabsTrigger value="stats">数据统计</TabsTrigger>
          </TabsList>

          {/* K线图 */}
          <TabsContent value="kline" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>好感度K线图</CardTitle>
                <CardDescription>展示好感度随时间的变化趋势</CardDescription>
              </CardHeader>
              <CardContent>
                {klineData && klineData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={400}>
                    <ComposedChart data={klineData}>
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
                {klineData && klineData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <ComposedChart data={klineData}>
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
            {klineData && klineData.length > 0 && (
              <EmotionalValueTrendChart data={klineData} />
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
                      <span className="font-medium">{((result?.userInvestment ?? 0) * 100).toFixed(1)}%</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">对方投入</span>
                      <span className="font-medium">{((result?.partnerInvestment ?? 0) * 100).toFixed(1)}%</span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">我的消息数</span>
                      <span className="font-medium">{result?.userMessageCount ?? 0}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">对方消息数</span>
                      <span className="font-medium">{result?.partnerMessageCount ?? 0}</span>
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
                  <CardTitle>情绪价值</CardTitle>
                  <CardDescription>基于每日情感付出对比的评分</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">整体情绪价值</span>
                      <span className={`font-medium ${
                        (result?.emotionalValue ?? 0) > 0.1 ? 'text-green-600' :
                        (result?.emotionalValue ?? 0) < -0.1 ? 'text-red-600' :
                        'text-gray-600'
                      }`}>
                        {(result?.emotionalValue ?? 0).toFixed(2)}
                      </span>
                    </div>
                  </div>
                  <div className="text-xs text-muted-foreground space-y-1">
                    <p>• 正值：对方情感付出更多（对方更关心你）</p>
                    <p>• 零值：双方情感付出平衡</p>
                    <p>• 负值：你的情感付出更多（你更关心对方）</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>

        {/* CTA */}
        <Card className="bg-gradient-to-r from-purple-500 to-blue-500 text-white">
          <CardContent className="py-8 text-center space-y-4">
            <h2 className="text-2xl font-bold">想要分析你的社交关系？</h2>
            <p className="text-white/90">上传微信聊天记录，获取专业的社交关系分析报告</p>
            <Link href="/">
              <Button size="lg" variant="secondary">
                开始分析
              </Button>
            </Link>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
