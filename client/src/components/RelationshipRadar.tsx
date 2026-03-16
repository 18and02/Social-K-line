import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip } from "recharts";

interface RadarMetrics {
  interactionIntensity?: number | null;
  reciprocityBalance?: number | null;
  responseEngagement?: number | null;
  conversationDepth?: number | null;
  rhythmSync?: number | null;
  positivityRatio?: number | null;
}

interface RelationshipRadarProps {
  metrics: RadarMetrics;
  title?: string;
  description?: string;
}

/**
 * 6维关系雷达图
 * 
 * 维度说明（基于学术研究）：
 * 1. 互动强度 - Gilbert的互动强度维度，关系强度最强的预测因子
 * 2. 互惠平衡 - Granovetter的互惠服务维度
 * 3. 情感质量 - Gottman的5:1黄金比例
 * 4. 响应积极 - Holtzman关于回复频率与关系满意度的研究
 * 5. 对话深度 - Emmers-Sommer关于沟通质量与亲密度的研究
 * 6. 节奏同步 - LSM理论，沟通适应理论
 */
export function RelationshipRadar({ metrics, title = "关系六维雷达图", description }: RelationshipRadarProps) {
  // 将情感正负比标准化到0-100（以10为满分）
  const normalizedPositivity = Math.min(((metrics.positivityRatio ?? 5) / 10) * 100, 100);

  const radarData = [
    {
      dimension: "互动强度",
      value: ((metrics.interactionIntensity ?? 0) * 100).toFixed(0),
      fullMark: 100,
      tooltip: "双方互动的总量和频率",
    },
    {
      dimension: "互惠平衡",
      value: ((metrics.reciprocityBalance ?? 0) * 100).toFixed(0),
      fullMark: 100,
      tooltip: "双方付出的对称程度",
    },
    {
      dimension: "情感质量",
      value: normalizedPositivity.toFixed(0),
      fullMark: 100,
      tooltip: "正面与负面情感的比例",
    },
    {
      dimension: "响应积极",
      value: ((metrics.responseEngagement ?? 0) * 100).toFixed(0),
      fullMark: 100,
      tooltip: "回复的速度和一致性",
    },
    {
      dimension: "对话深度",
      value: ((metrics.conversationDepth ?? 0) * 100).toFixed(0),
      fullMark: 100,
      tooltip: "对话的长度和深入程度",
    },
    {
      dimension: "节奏同步",
      value: ((metrics.rhythmSync ?? 0) * 100).toFixed(0),
      fullMark: 100,
      tooltip: "双方沟通模式的匹配度",
    },
  ];

  // 计算平均分
  const avgScore = radarData.reduce((sum, d) => sum + Number(d.value), 0) / radarData.length;

  // 找到最高和最低维度
  const sorted = [...radarData].sort((a, b) => Number(a.value) - Number(b.value));
  const lowest = sorted[0];
  const highest = sorted[sorted.length - 1];

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white/95 backdrop-blur-sm border border-purple-200 rounded-lg p-3 shadow-lg">
          <p className="font-semibold text-gray-900">{data.dimension}</p>
          <p className="text-purple-600 font-bold text-lg">{data.value}分</p>
          <p className="text-xs text-gray-500 mt-1">{data.tooltip}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <Card className="border-purple-200">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>{title}</span>
          <span className="text-sm font-normal text-muted-foreground">
            综合均分 <span className="text-purple-600 font-bold">{avgScore.toFixed(0)}</span>/100
          </span>
        </CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={350}>
          <RadarChart data={radarData}>
            <PolarGrid stroke="#e9d5ff" />
            <PolarAngleAxis
              dataKey="dimension"
              tick={{ fill: "#6b7280", fontSize: 13, fontWeight: 500 }}
            />
            <PolarRadiusAxis
              angle={90}
              domain={[0, 100]}
              tick={{ fill: "#9ca3af", fontSize: 10 }}
              tickCount={5}
            />
            <Radar
              name="关系维度"
              dataKey="value"
              stroke="#8b5cf6"
              fill="#8b5cf6"
              fillOpacity={0.25}
              strokeWidth={2}
            />
            <Tooltip content={<CustomTooltip />} />
          </RadarChart>
        </ResponsiveContainer>

        {/* 维度摘要 */}
        <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div className="flex items-center gap-2 p-2 rounded-lg bg-green-50 border border-green-200">
            <span className="text-green-600 font-medium">最强维度</span>
            <span className="text-gray-700">{highest.dimension} ({highest.value}分)</span>
          </div>
          <div className="flex items-center gap-2 p-2 rounded-lg bg-amber-50 border border-amber-200">
            <span className="text-amber-600 font-medium">待提升</span>
            <span className="text-gray-700">{lowest.dimension} ({lowest.value}分)</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * 多关系对比雷达图（用于CompareAnalysis页面）
 */
interface CompareRadarProps {
  analyses: Array<{
    name: string;
    metrics: RadarMetrics;
    color: string;
  }>;
}

export function CompareRadar({ analyses }: CompareRadarProps) {
  if (analyses.length === 0) return null;

  const dimensions = [
    { key: "interactionIntensity", label: "互动强度" },
    { key: "reciprocityBalance", label: "互惠平衡" },
    { key: "positivityRatio", label: "情感质量" },
    { key: "responseEngagement", label: "响应积极" },
    { key: "conversationDepth", label: "对话深度" },
    { key: "rhythmSync", label: "节奏同步" },
  ];

  const radarData = dimensions.map(dim => {
    const entry: any = { dimension: dim.label };
    analyses.forEach((a, idx) => {
      let value: number;
      if (dim.key === "positivityRatio") {
        value = Math.min(((a.metrics.positivityRatio ?? 5) / 10) * 100, 100);
      } else {
        value = ((a.metrics as any)[dim.key] ?? 0) * 100;
      }
      entry[`关系${idx + 1}`] = value.toFixed(0);
    });
    return entry;
  });

  return (
    <ResponsiveContainer width="100%" height={400}>
      <RadarChart data={radarData}>
        <PolarGrid stroke="#e9d5ff" />
        <PolarAngleAxis dataKey="dimension" tick={{ fill: "#6b7280", fontSize: 12 }} />
        <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fill: "#9ca3af", fontSize: 10 }} />
        {analyses.map((a, idx) => (
          <Radar
            key={idx}
            name={a.name}
            dataKey={`关系${idx + 1}`}
            stroke={a.color}
            fill={a.color}
            fillOpacity={0.2}
          />
        ))}
        <Tooltip />
      </RadarChart>
    </ResponsiveContainer>
  );
}
