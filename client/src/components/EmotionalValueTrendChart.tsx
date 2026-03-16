import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp } from 'lucide-react';

interface KlineDataPoint {
  date: string;
  timestamp: number;
  userEmotionalValue: number; // 每天的情绪价值评分（+1/0/-1）
}

interface EmotionalValueTrendChartProps {
  data: KlineDataPoint[];
}

export function EmotionalValueTrendChart({ data }: EmotionalValueTrendChartProps) {
  // 转换数据格式
  const chartData = data.map(item => ({
    date: new Date(item.timestamp).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' }),
    fullDate: item.date,
    score: item.userEmotionalValue, // 情绪价值评分（+1/0/-1）
  }));

  // 自定义Tooltip
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const score = payload[0].value as number;
      let description = '';
      if (score > 0.5) {
        description = '对方付出明显更多';
      } else if (score > 0.1) {
        description = '对方付出稍多';
      } else if (score > -0.1) {
        description = '双方付出平衡';
      } else if (score > -0.5) {
        description = '你付出稍多';
      } else {
        description = '你付出明显更多';
      }
      
      return (
        <div className="bg-background border border-border rounded-lg p-3 shadow-lg">
          <p className="text-sm font-medium mb-2">{payload[0].payload.fullDate}</p>
          <p className={`text-sm font-medium ${
            score > 0.1 ? 'text-green-600' :
            score < -0.1 ? 'text-red-600' :
            'text-gray-600'
          }`}>
            评分: {score > 0 ? '+' : ''}{score.toFixed(2)}
          </p>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
      );
    }
    return null;
  };

  if (!data || data.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5" />
            情绪价值趋势
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[300px] flex items-center justify-center text-muted-foreground">
            暂无数据
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="w-5 h-5" />
          情绪价值趋势
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis 
                dataKey="date" 
                className="text-xs"
                tick={{ fill: 'hsl(var(--muted-foreground))' }}
              />
              <YAxis 
                domain={[-1, 1]}
                ticks={[-1, -0.5, 0, 0.5, 1]}
                className="text-xs"
                tick={{ fill: 'hsl(var(--muted-foreground))' }}
                label={{ value: '情绪价值评分', angle: -90, position: 'insideLeft', style: { fill: 'hsl(var(--muted-foreground))' } }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend 
                wrapperStyle={{ paddingTop: '20px' }}
                iconType="line"
                formatter={() => '每日情绪价值评分'}
              />
              
              {/* 0线参考线 */}
              <ReferenceLine y={0} stroke="#888" strokeDasharray="3 3" />
              
              {/* 情绪价值评分线 */}
              <Line 
                type="monotone" 
                dataKey="score" 
                stroke="#8b5cf6" 
                strokeWidth={2}
                dot={{ fill: '#8b5cf6', r: 3 }}
                activeDot={{ r: 5 }}
                connectNulls
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-4 text-sm text-muted-foreground space-y-1">
          <p>• +1.0：对方情感付出远超你（你获得更多情绪价值）</p>
          <p>• 0.0：双方情感付出平衡</p>
          <p>• -1.0：你的情感付出远超对方（对方获得更多情绪价值）</p>
          <p>• 趋势上升表示对方付出增加，下降则表示你的付出增加</p>
        </div>
      </CardContent>
    </Card>
  );
}
