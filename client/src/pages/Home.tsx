import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getLoginUrl } from "@/const";
import { BarChart3, Heart, TrendingUp, Sparkles, ArrowRight, LineChart } from "lucide-react";
import { Link } from "wouter";

export default function Home() {
  const { user, loading, isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-indigo-50">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Heart className="w-8 h-8 text-primary" />
            <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
              社交K线分析
            </h1>
          </div>
          <div>
            {loading ? (
              <Button variant="ghost" disabled>加载中...</Button>
            ) : isAuthenticated ? (
              <Link href="/dashboard">
                <Button>进入控制台</Button>
              </Link>
            ) : (
              <Button asChild>
                <a href={getLoginUrl()}>登录</a>
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container py-20">
        <div className="max-w-4xl mx-auto text-center space-y-8">
          <div className="inline-block">
            <div className="flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-full text-sm font-medium">
              <Sparkles className="w-4 h-4" />
              <span>AI驱动的社交关系分析工具</span>
            </div>
          </div>
          
          <h2 className="text-5xl font-bold leading-tight">
            用<span className="bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">交际K线</span>
            <br />
            量化你的社交关系
          </h2>
          
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            上传微信聊天记录，通过先进的LLM技术深度分析情感倾向、好感度、投入成本，
            以K线图形式可视化展示社交关系的投入产出，获得AI驱动的交际建议
          </p>

          <div className="flex gap-4 justify-center">
            {isAuthenticated ? (
              <>
                <Link href="/new">
                  <Button size="lg" className="gap-2">
                    <TrendingUp className="w-5 h-5" />
                    开始分析
                  </Button>
                </Link>
                <Link href="/dashboard">
                  <Button size="lg" variant="outline" className="gap-2">
                    查看历史记录
                    <ArrowRight className="w-5 h-5" />
                  </Button>
                </Link>
              </>
            ) : (
              <Button size="lg" asChild className="gap-2">
                <a href={getLoginUrl()}>
                  立即开始
                  <ArrowRight className="w-5 h-5" />
                </a>
              </Button>
            )}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="container py-20">
        <div className="max-w-6xl mx-auto">
          <h3 className="text-3xl font-bold text-center mb-12">核心功能</h3>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            <Card className="border-2 hover:border-primary/50 transition-all hover:shadow-lg">
              <CardContent className="pt-6 space-y-4">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Heart className="w-6 h-6 text-primary" />
                </div>
                <h4 className="text-xl font-semibold">情感深度分析</h4>
                <p className="text-muted-foreground">
                  使用先进的LLM模型分析每条消息的情感色彩、语气变化、隐含意图，精准评估好感度和情绪价值
                </p>
              </CardContent>
            </Card>

            <Card className="border-2 hover:border-primary/50 transition-all hover:shadow-lg">
              <CardContent className="pt-6 space-y-4">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                  <LineChart className="w-6 h-6 text-primary" />
                </div>
                <h4 className="text-xl font-semibold">交际K线图</h4>
                <p className="text-muted-foreground">
                  类似股票K线的可视化图表，直观展示好感度、投入成本、情绪价值随时间的变化趋势
                </p>
              </CardContent>
            </Card>

            <Card className="border-2 hover:border-primary/50 transition-all hover:shadow-lg">
              <CardContent className="pt-6 space-y-4">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-primary" />
                </div>
                <h4 className="text-xl font-semibold">投入产出分析</h4>
                <p className="text-muted-foreground">
                  量化消息长度、回复速度、主动发起次数等指标，计算情感投入产出比，分析关系平衡性
                </p>
              </CardContent>
            </Card>

            <Card className="border-2 hover:border-primary/50 transition-all hover:shadow-lg">
              <CardContent className="pt-6 space-y-4">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Sparkles className="w-6 h-6 text-primary" />
                </div>
                <h4 className="text-xl font-semibold">特殊事件标注</h4>
                <p className="text-muted-foreground">
                  自动识别重要对话、情绪转折点、长时间未联系等关键时刻，在K线图上清晰标注
                </p>
              </CardContent>
            </Card>

            <Card className="border-2 hover:border-primary/50 transition-all hover:shadow-lg">
              <CardContent className="pt-6 space-y-4">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                  <BarChart3 className="w-6 h-6 text-primary" />
                </div>
                <h4 className="text-xl font-semibold">数据可视化仪表盘</h4>
                <p className="text-muted-foreground">
                  展示关键指标的汇总统计，包括总体好感度趋势、互动频率、情绪健康度等多维度数据
                </p>
              </CardContent>
            </Card>

            <Card className="border-2 hover:border-primary/50 transition-all hover:shadow-lg">
              <CardContent className="pt-6 space-y-4">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Sparkles className="w-6 h-6 text-primary" />
                </div>
                <h4 className="text-xl font-semibold">AI交际建议</h4>
                <p className="text-muted-foreground">
                  基于深度分析结果，AI生成个性化的社交关系维护建议和具体改进措施
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="container py-20">
        <Card className="max-w-4xl mx-auto bg-gradient-to-r from-purple-600 to-blue-600 border-0 text-white">
          <CardContent className="py-12 text-center space-y-6">
            <h3 className="text-3xl font-bold">准备好量化你的社交关系了吗？</h3>
            <p className="text-lg text-white/90 max-w-2xl mx-auto">
              立即上传微信聊天记录，获取专业的情感分析和交际建议
            </p>
            {isAuthenticated ? (
              <Link href="/new">
                <Button size="lg" variant="secondary" className="gap-2">
                  <TrendingUp className="w-5 h-5" />
                  开始分析
                </Button>
              </Link>
            ) : (
              <Button size="lg" variant="secondary" asChild className="gap-2">
                <a href={getLoginUrl()}>
                  立即开始
                  <ArrowRight className="w-5 h-5" />
                </a>
              </Button>
            )}
          </CardContent>
        </Card>
      </section>

      {/* Footer */}
      <footer className="border-t bg-white/80 backdrop-blur-sm py-8">
        <div className="container text-center text-muted-foreground">
          <p>© 2026 微信社交K线分析. 使用AI技术深度理解社交关系.</p>
        </div>
      </footer>
    </div>
  );
}
