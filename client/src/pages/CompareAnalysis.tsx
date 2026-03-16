import { useState } from "react";
import { useLocation, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, TrendingUp, TrendingDown, Minus, Shield, Activity, Sparkles } from "lucide-react";
import { CompareRadar } from "@/components/RelationshipRadar";

export default function CompareAnalysis() {
  const [, setLocation] = useLocation();
  const [, params] = useRoute("/compare");
  
  const { data: analyses, isLoading } = trpc.analysis.list.useQuery();
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  
  const toggleSelection = (id: number) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter(sid => sid !== id));
    } else {
      if (selectedIds.length < 3) {
        setSelectedIds([...selectedIds, id]);
      }
    }
  };
  
  const selectedAnalyses = analyses?.filter(a => selectedIds.includes(a.id)) || [];
  const colors = ["#8b5cf6", "#ec4899", "#f59e0b"];
  
  // 获取关系健康等级标签
  const getHealthLabel = (health: number) => {
    if (health >= 0.8) return { text: "非常健康", color: "bg-green-100 text-green-700" };
    if (health >= 0.6) return { text: "较为健康", color: "bg-emerald-100 text-emerald-700" };
    if (health >= 0.4) return { text: "需要关注", color: "bg-yellow-100 text-yellow-700" };
    if (health >= 0.2) return { text: "存在问题", color: "bg-orange-100 text-orange-700" };
    return { text: "严重失衡", color: "bg-red-100 text-red-700" };
  };
  
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-pink-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-gray-600">加载中...</p>
        </div>
      </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-pink-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-purple-100 sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => setLocation("/")}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              返回
            </Button>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
              关系对比分析
            </h1>
          </div>
          <div className="text-sm text-gray-600">
            已选择 {selectedIds.length}/3 个关系
          </div>
        </div>
      </header>
      
      <main className="container mx-auto px-4 py-8">
        {selectedIds.length === 0 && (
          <Card className="mb-8 border-purple-200 bg-purple-50/50">
            <CardContent className="pt-6">
              <p className="text-center text-gray-600">
                请从下方选择2-3个分析记录进行对比
              </p>
            </CardContent>
          </Card>
        )}
        
        {selectedIds.length > 0 && (
          <>
            {/* 新6维雷达图 */}
            <Card className="mb-8 border-purple-200">
              <CardHeader>
                <CardTitle>六维关系对比雷达图</CardTitle>
                <CardDescription>
                  基于学术研究的6个核心维度，全面对比不同关系的质量
                </CardDescription>
              </CardHeader>
              <CardContent>
                <CompareRadar
                  analyses={selectedAnalyses.map((a, idx) => ({
                    name: a.chatPartnerName || a.title || `关系${idx + 1}`,
                    metrics: {
                      interactionIntensity: a.result?.interactionIntensity,
                      reciprocityBalance: a.result?.reciprocityBalance,
                      responseEngagement: a.result?.responseEngagement,
                      conversationDepth: a.result?.conversationDepth,
                      rhythmSync: a.result?.rhythmSync,
                      positivityRatio: a.result?.positivityRatio,
                    },
                    color: colors[idx],
                  }))}
                />
                {/* 图例 */}
                <div className="flex justify-center gap-6 mt-4">
                  {selectedAnalyses.map((a, idx) => (
                    <div key={a.id} className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: colors[idx] }} />
                      <span className="text-sm text-gray-600">
                        {a.chatPartnerName || a.title || `关系${idx + 1}`}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* 综合指标对比 */}
            <Card className="mb-8 border-purple-200">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-purple-600" />
                  综合指标对比
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-3">
                  {selectedAnalyses.map((a, idx) => {
                    const rhi = a.result?.relationshipHealth ?? 0;
                    const healthLabel = getHealthLabel(rhi);
                    const trendData = a.result?.trendData as any;
                    return (
                      <Card key={a.id} className="border-2" style={{ borderColor: colors[idx] + '40' }}>
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base" style={{ color: colors[idx] }}>
                            {a.chatPartnerName || a.title || `关系${idx + 1}`}
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-500">关系健康指数</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xl font-bold">{(rhi * 100).toFixed(0)}</span>
                              <Badge className={healthLabel.color}>{healthLabel.text}</Badge>
                            </div>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-500">情感正负比</span>
                            <span className="font-semibold">{(a.result?.positivityRatio ?? 5).toFixed(1)} : 1</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-500">收益平衡度</span>
                            <span className="font-semibold">{((a.result?.improvedProfitLoss ?? 0.5) * 100).toFixed(0)}%</span>
                          </div>
                          {trendData?.stage && (
                            <div className="flex items-center justify-between">
                              <span className="text-sm text-gray-500">关系阶段</span>
                              <Badge variant="outline">{trendData.stage}</Badge>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
            
            {/* 详细数据对比表 */}
            <Card className="border-purple-200">
              <CardHeader>
                <CardTitle>详细数据对比</CardTitle>
                <CardDescription>各项指标的具体数值和对比</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-purple-200">
                        <th className="text-left py-3 px-4 font-semibold text-gray-700">指标</th>
                        {selectedAnalyses.map((analysis, idx) => (
                          <th key={analysis.id} className="text-center py-3 px-4 font-semibold" style={{ color: colors[idx] }}>
                            {analysis.chatPartnerName || analysis.title || `关系${idx + 1}`}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {/* 行为层指标 */}
                      <tr className="bg-purple-50/50">
                        <td colSpan={selectedAnalyses.length + 1} className="py-2 px-4 text-xs font-semibold text-purple-600 uppercase tracking-wider">
                          行为层指标
                        </td>
                      </tr>
                      <tr className="border-b border-purple-100">
                        <td className="py-3 px-4 text-gray-700">互动强度</td>
                        {selectedAnalyses.map(a => (
                          <td key={a.id} className="text-center py-3 px-4 font-semibold">
                            {((a.result?.interactionIntensity ?? 0) * 100).toFixed(0)}
                          </td>
                        ))}
                      </tr>
                      <tr className="border-b border-purple-100">
                        <td className="py-3 px-4 text-gray-700">互惠平衡</td>
                        {selectedAnalyses.map(a => (
                          <td key={a.id} className="text-center py-3 px-4 font-semibold">
                            {((a.result?.reciprocityBalance ?? 0) * 100).toFixed(0)}
                          </td>
                        ))}
                      </tr>
                      <tr className="border-b border-purple-100">
                        <td className="py-3 px-4 text-gray-700">响应积极度</td>
                        {selectedAnalyses.map(a => (
                          <td key={a.id} className="text-center py-3 px-4 font-semibold">
                            {((a.result?.responseEngagement ?? 0) * 100).toFixed(0)}
                          </td>
                        ))}
                      </tr>
                      <tr className="border-b border-purple-100">
                        <td className="py-3 px-4 text-gray-700">对话深度</td>
                        {selectedAnalyses.map(a => (
                          <td key={a.id} className="text-center py-3 px-4 font-semibold">
                            {((a.result?.conversationDepth ?? 0) * 100).toFixed(0)}
                          </td>
                        ))}
                      </tr>
                      <tr className="border-b border-purple-100">
                        <td className="py-3 px-4 text-gray-700">节奏同步</td>
                        {selectedAnalyses.map(a => (
                          <td key={a.id} className="text-center py-3 px-4 font-semibold">
                            {((a.result?.rhythmSync ?? 0) * 100).toFixed(0)}
                          </td>
                        ))}
                      </tr>

                      {/* 语义层指标 */}
                      <tr className="bg-purple-50/50">
                        <td colSpan={selectedAnalyses.length + 1} className="py-2 px-4 text-xs font-semibold text-purple-600 uppercase tracking-wider">
                          语义层指标
                        </td>
                      </tr>
                      <tr className="border-b border-purple-100">
                        <td className="py-3 px-4 text-gray-700">情感正负比</td>
                        {selectedAnalyses.map(a => (
                          <td key={a.id} className="text-center py-3 px-4 font-semibold">
                            {(a.result?.positivityRatio ?? 5).toFixed(1)} : 1
                          </td>
                        ))}
                      </tr>
                      <tr className="border-b border-purple-100">
                        <td className="py-3 px-4 text-gray-700">整体好感度</td>
                        {selectedAnalyses.map(a => (
                          <td key={a.id} className="text-center py-3 px-4 font-semibold">
                            {((a.result?.overallAffection || 0) * 100).toFixed(1)}%
                          </td>
                        ))}
                      </tr>

                      {/* 综合层指标 */}
                      <tr className="bg-purple-50/50">
                        <td colSpan={selectedAnalyses.length + 1} className="py-2 px-4 text-xs font-semibold text-purple-600 uppercase tracking-wider">
                          综合层指标
                        </td>
                      </tr>
                      <tr className="border-b border-purple-100">
                        <td className="py-3 px-4 text-gray-700">关系健康指数</td>
                        {selectedAnalyses.map(a => (
                          <td key={a.id} className="text-center py-3 px-4 font-semibold">
                            {((a.result?.relationshipHealth ?? 0) * 100).toFixed(0)}
                          </td>
                        ))}
                      </tr>
                      <tr className="border-b border-purple-100">
                        <td className="py-3 px-4 text-gray-700">收益平衡度</td>
                        {selectedAnalyses.map(a => (
                          <td key={a.id} className="text-center py-3 px-4 font-semibold">
                            {((a.result?.improvedProfitLoss ?? 0.5) * 100).toFixed(0)}%
                          </td>
                        ))}
                      </tr>

                      {/* 基础统计 */}
                      <tr className="bg-purple-50/50">
                        <td colSpan={selectedAnalyses.length + 1} className="py-2 px-4 text-xs font-semibold text-purple-600 uppercase tracking-wider">
                          基础统计
                        </td>
                      </tr>
                      <tr className="border-b border-purple-100">
                        <td className="py-3 px-4 text-gray-700">总消息数</td>
                        {selectedAnalyses.map(a => (
                          <td key={a.id} className="text-center py-3 px-4">
                            {a.totalMessages || 0}
                          </td>
                        ))}
                      </tr>
                      <tr className="border-b border-purple-100">
                        <td className="py-3 px-4 text-gray-700">我的消息数</td>
                        {selectedAnalyses.map(a => (
                          <td key={a.id} className="text-center py-3 px-4">
                            {a.result?.userMessageCount || 0}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="py-3 px-4 text-gray-700">对方消息数</td>
                        {selectedAnalyses.map(a => (
                          <td key={a.id} className="text-center py-3 px-4">
                            {a.result?.partnerMessageCount || 0}
                          </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </>
        )}
        
        {/* 分析记录选择列表 */}
        <Card className="mt-8 border-purple-200">
          <CardHeader>
            <CardTitle>选择要对比的分析记录</CardTitle>
            <CardDescription>最多可选择3个分析记录进行对比</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {analyses && analyses.length > 0 ? (
                analyses.map((analysis) => {
                  const rhi = analysis.result?.relationshipHealth ?? 0;
                  const healthLabel = getHealthLabel(rhi);
                  return (
                    <div
                      key={analysis.id}
                      className={`flex items-center gap-4 p-4 rounded-lg border-2 transition-all cursor-pointer ${
                        selectedIds.includes(analysis.id)
                          ? "border-purple-500 bg-purple-50"
                          : "border-gray-200 hover:border-purple-300"
                      }`}
                      onClick={() => toggleSelection(analysis.id)}
                    >
                      <Checkbox
                        checked={selectedIds.includes(analysis.id)}
                        onCheckedChange={() => toggleSelection(analysis.id)}
                        disabled={!selectedIds.includes(analysis.id) && selectedIds.length >= 3}
                      />
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900">
                          {analysis.chatPartnerName || analysis.title || "未命名对话"}
                        </h3>
                        <p className="text-sm text-gray-600">
                          {new Date(analysis.createdAt).toLocaleDateString()} · {analysis.totalMessages || 0} 条消息
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="text-sm text-gray-600">关系健康</div>
                        <div className="flex items-center gap-2">
                          <span className="text-lg font-semibold text-purple-600">
                            {(rhi * 100).toFixed(0)}
                          </span>
                          <Badge className={`text-xs ${healthLabel.color}`}>{healthLabel.text}</Badge>
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="text-center text-gray-500 py-8">
                  暂无分析记录，请先上传聊天记录进行分析
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
