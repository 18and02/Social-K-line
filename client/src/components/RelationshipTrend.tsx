import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, TrendingDown, Minus, Activity, Shield, AlertTriangle, Sparkles } from "lucide-react";

interface TrendData {
  shortTermTrend: number;
  midTermTrend: number;
  trendConsistency: boolean;
  volatility: number;
  stage: string;
  stageDescription: string;
}

interface RelationshipTrendProps {
  trendData: TrendData | null;
  relationshipHealth: number;
  positivityRatio: number;
  improvedProfitLoss: number;
}

function getStageColor(stage: string): string {
  switch (stage) {
    case "稳定升温期": return "bg-green-100 text-green-700 border-green-300";
    case "快速升温期": return "bg-emerald-100 text-emerald-700 border-emerald-300";
    case "稳定期": return "bg-blue-100 text-blue-700 border-blue-300";
    case "回暖期": return "bg-cyan-100 text-cyan-700 border-cyan-300";
    case "过渡期": return "bg-yellow-100 text-yellow-700 border-yellow-300";
    case "波动期": return "bg-orange-100 text-orange-700 border-orange-300";
    case "持续降温期": return "bg-red-100 text-red-700 border-red-300";
    case "危机期": return "bg-red-200 text-red-800 border-red-400";
    default: return "bg-gray-100 text-gray-700 border-gray-300";
  }
}

function getStageIcon(stage: string) {
  switch (stage) {
    case "稳定升温期":
    case "快速升温期":
      return <TrendingUp className="w-5 h-5" />;
    case "稳定期":
      return <Shield className="w-5 h-5" />;
    case "回暖期":
      return <Sparkles className="w-5 h-5" />;
    case "波动期":
    case "过渡期":
      return <Activity className="w-5 h-5" />;
    case "持续降温期":
    case "危机期":
      return <AlertTriangle className="w-5 h-5" />;
    default:
      return <Minus className="w-5 h-5" />;
  }
}

function getHealthLabel(health: number): { text: string; color: string } {
  if (health >= 0.8) return { text: "非常健康", color: "text-green-600" };
  if (health >= 0.6) return { text: "较为健康", color: "text-emerald-600" };
  if (health >= 0.4) return { text: "需要关注", color: "text-yellow-600" };
  if (health >= 0.2) return { text: "存在问题", color: "text-orange-600" };
  return { text: "严重失衡", color: "text-red-600" };
}

function getPositivityLabel(ratio: number): { text: string; color: string } {
  if (ratio >= 5) return { text: "健康 (≥5:1)", color: "text-green-600" };
  if (ratio >= 3) return { text: "一般 (3-5:1)", color: "text-yellow-600" };
  if (ratio >= 1) return { text: "偏低 (1-3:1)", color: "text-orange-600" };
  return { text: "不健康 (<1:1)", color: "text-red-600" };
}

export function RelationshipTrend({ trendData, relationshipHealth, positivityRatio, improvedProfitLoss }: RelationshipTrendProps) {
  const healthLabel = getHealthLabel(relationshipHealth);
  const positivityLabel = getPositivityLabel(positivityRatio);

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {/* 关系健康指数 */}
      <Card className="border-purple-200">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Shield className="w-5 h-5 text-purple-600" />
            关系健康指数 (RHI)
          </CardTitle>
          <CardDescription>基于互惠、情感、响应、深度、同步5个维度综合评估</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-end gap-3 mb-4">
            <span className="text-4xl font-bold text-purple-600">
              {(relationshipHealth * 100).toFixed(0)}
            </span>
            <span className="text-lg text-gray-500 mb-1">/100</span>
            <Badge variant="outline" className={`ml-auto ${healthLabel.color} border-current`}>
              {healthLabel.text}
            </Badge>
          </div>
          {/* 进度条 */}
          <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500 bg-gradient-to-r from-red-400 via-yellow-400 via-green-400 to-emerald-500"
              style={{ width: `${relationshipHealth * 100}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-gray-400 mt-1">
            <span>0</span>
            <span>20</span>
            <span>40</span>
            <span>60</span>
            <span>80</span>
            <span>100</span>
          </div>
        </CardContent>
      </Card>

      {/* 关系阶段 */}
      <Card className="border-purple-200">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Activity className="w-5 h-5 text-purple-600" />
            关系趋势阶段
          </CardTitle>
          <CardDescription>基于好感度移动平均线和波动率判断</CardDescription>
        </CardHeader>
        <CardContent>
          {trendData ? (
            <>
              <div className={`flex items-center gap-3 p-4 rounded-xl border ${getStageColor(trendData.stage)} mb-4`}>
                {getStageIcon(trendData.stage)}
                <div>
                  <p className="font-bold text-lg">{trendData.stage}</p>
                  <p className="text-sm opacity-80">{trendData.stageDescription}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="flex items-center gap-2">
                  <span className="text-gray-500">短期趋势</span>
                  {trendData.shortTermTrend > 0.005 ? (
                    <TrendingUp className="w-4 h-4 text-green-500" />
                  ) : trendData.shortTermTrend < -0.005 ? (
                    <TrendingDown className="w-4 h-4 text-red-500" />
                  ) : (
                    <Minus className="w-4 h-4 text-gray-400" />
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-gray-500">中期趋势</span>
                  {trendData.midTermTrend > 0.005 ? (
                    <TrendingUp className="w-4 h-4 text-green-500" />
                  ) : trendData.midTermTrend < -0.005 ? (
                    <TrendingDown className="w-4 h-4 text-red-500" />
                  ) : (
                    <Minus className="w-4 h-4 text-gray-400" />
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-gray-500">波动率</span>
                  <span className="font-medium">{(trendData.volatility * 100).toFixed(1)}%</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-gray-500">趋势一致</span>
                  <span className={`font-medium ${trendData.trendConsistency ? 'text-green-600' : 'text-amber-600'}`}>
                    {trendData.trendConsistency ? '是' : '否'}
                  </span>
                </div>
              </div>
            </>
          ) : (
            <p className="text-center text-muted-foreground py-4">暂无趋势数据</p>
          )}
        </CardContent>
      </Card>

      {/* 情感正负比 */}
      <Card className="border-purple-200">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-purple-600" />
            情感正负比 (Gottman比例)
          </CardTitle>
          <CardDescription>Gottman研究表明，5:1是健康关系的黄金比例</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-end gap-2 mb-3">
            <span className="text-3xl font-bold text-purple-600">
              {positivityRatio.toFixed(1)}
            </span>
            <span className="text-lg text-gray-500 mb-0.5">: 1</span>
            <Badge variant="outline" className={`ml-auto ${positivityLabel.color} border-current`}>
              {positivityLabel.text}
            </Badge>
          </div>
          {/* 可视化标尺 */}
          <div className="relative w-full h-8 bg-gradient-to-r from-red-200 via-yellow-200 to-green-200 rounded-full overflow-hidden">
            <div
              className="absolute top-0 h-full w-1 bg-purple-600 rounded-full shadow-md"
              style={{ left: `${Math.min((positivityRatio / 10) * 100, 100)}%` }}
            />
            {/* 5:1 标记线 */}
            <div
              className="absolute top-0 h-full w-0.5 bg-gray-600 opacity-50"
              style={{ left: "50%" }}
            />
          </div>
          <div className="flex justify-between text-xs text-gray-400 mt-1">
            <span>0:1</span>
            <span>2.5:1</span>
            <span className="font-medium text-gray-600">5:1 (健康线)</span>
            <span>7.5:1</span>
            <span>10:1</span>
          </div>
        </CardContent>
      </Card>

      {/* 改进版盈亏比 */}
      <Card className="border-purple-200">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-purple-600" />
            收益平衡度
          </CardTitle>
          <CardDescription>双方在关系中获得的情感收益是否平衡</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-end gap-2 mb-3">
            <span className="text-3xl font-bold text-purple-600">
              {(improvedProfitLoss * 100).toFixed(0)}
            </span>
            <span className="text-lg text-gray-500 mb-0.5">%</span>
            <Badge variant="outline" className={`ml-auto ${
              improvedProfitLoss >= 0.7 ? 'text-green-600 border-green-300' :
              improvedProfitLoss >= 0.4 ? 'text-yellow-600 border-yellow-300' :
              'text-red-600 border-red-300'
            }`}>
              {improvedProfitLoss >= 0.7 ? '较为平衡' :
               improvedProfitLoss >= 0.4 ? '略有失衡' : '明显失衡'}
            </Badge>
          </div>
          <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                improvedProfitLoss >= 0.7 ? 'bg-green-500' :
                improvedProfitLoss >= 0.4 ? 'bg-yellow-500' : 'bg-red-500'
              }`}
              style={{ width: `${improvedProfitLoss * 100}%` }}
            />
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            100% 表示双方收益完全平衡，0% 表示完全失衡
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
