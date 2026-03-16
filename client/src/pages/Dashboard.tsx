import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { Heart, Plus, Loader2, Calendar, MessageSquare, TrendingUp, ArrowLeft, Trash2, GitCompare } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { useEffect } from "react";
import { Link, useLocation } from "wouter";
import { toast } from "sonner";

export default function Dashboard() {
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const utils = trpc.useUtils();

  const { data: analyses, isLoading } = trpc.analysis.list.useQuery(undefined, {
    enabled: isAuthenticated,
    refetchInterval: (query) => {
      // 如果有正在处理的分析，每2秒刷新一次
      const data = query.state.data;
      const hasProcessing = data?.some((a: any) => a.status === "processing" || a.status === "pending");
      return hasProcessing ? 2000 : false;
    },
  });

  const deleteMutation = trpc.analysis.delete.useMutation({
    onSuccess: () => {
      utils.analysis.list.invalidate();
      toast.success("分析记录已删除");
    },
    onError: (error) => {
      toast.error(`删除失败: ${error.message}`);
    },
  });

  if (authLoading) {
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
            <CardDescription>请先登录以查看您的分析记录</CardDescription>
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

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return <Badge variant="default" className="bg-green-500">已完成</Badge>;
      case "processing":
        return <Badge variant="default" className="bg-blue-500">分析中</Badge>;
      case "pending":
        return <Badge variant="secondary">等待中</Badge>;
      case "failed":
        return <Badge variant="destructive">失败</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-indigo-50">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="w-5 h-5" />
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <Heart className="w-6 h-6 text-primary" />
              <h1 className="text-xl font-bold">我的分析记录</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/compare">
              <Button variant="outline" className="gap-2">
                <GitCompare className="w-4 h-4" />
                对比分析
              </Button>
            </Link>
            <Link href="/new">
              <Button className="gap-2">
                <Plus className="w-4 h-4" />
                新建分析
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="container py-8">
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : !analyses || analyses.length === 0 ? (
          <Card className="max-w-2xl mx-auto">
            <CardContent className="py-20 text-center space-y-6">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
                <TrendingUp className="w-8 h-8 text-primary" />
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-semibold">还没有分析记录</h3>
                <p className="text-muted-foreground">
                  上传您的第一份微信聊天记录，开始量化社交关系
                </p>
              </div>
              <Link href="/new">
                <Button size="lg" className="gap-2">
                  <Plus className="w-5 h-5" />
                  创建第一个分析
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {analyses.map((analysis) => (
              <Card
                key={analysis.id}
                className="hover:shadow-lg transition-all cursor-pointer group relative"
                onClick={() => {
                  if (analysis.status === "completed") {
                    setLocation(`/analysis/${analysis.id}`);
                  }
                }}
              >
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-lg line-clamp-2">{analysis.title}</CardTitle>
                    {getStatusBadge(analysis.status)}
                  </div>
                  {analysis.chatPartnerName && (
                    <CardDescription className="flex items-center gap-2">
                      <MessageSquare className="w-4 h-4" />
                      与 {analysis.chatPartnerName} 的对话
                    </CardDescription>
                  )}
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2 text-sm text-muted-foreground">
                    {(analysis.totalMessages ?? 0) > 0 && (
                      <div className="flex items-center gap-2">
                        <MessageSquare className="w-4 h-4" />
                        <span>{analysis.totalMessages} 条消息</span>
                      </div>
                    )}
                    {analysis.startDate && analysis.endDate && (
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        <span>
                          {new Date(analysis.startDate).toLocaleDateString()} - {new Date(analysis.endDate).toLocaleDateString()}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      <span>创建于 {new Date(analysis.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>

                  {analysis.status === "failed" && analysis.errorMessage && (
                    <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">
                      {analysis.errorMessage}
                    </div>
                  )}

                  {(analysis.status === "processing" || analysis.status === "pending") && (
                    <div className="space-y-3 bg-blue-50 dark:bg-blue-950/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-blue-700 dark:text-blue-300 flex items-center gap-2">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          {analysis.progressMessage || "正在分析中..."}
                        </span>
                        <span className="text-sm font-semibold text-blue-700 dark:text-blue-300">
                          {analysis.progress || 0}%
                        </span>
                      </div>
                      <Progress value={analysis.progress || 0} className="h-2.5 bg-blue-100 dark:bg-blue-900" />
                      {analysis.totalMessages && analysis.totalMessages > 0 && (
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>总消息数：{analysis.totalMessages} 条</span>
                          {analysis.progress && analysis.progress > 0 && analysis.progress < 100 && (
                            <span>预计还需 {Math.ceil((100 - analysis.progress) / 2)} 秒</span>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex gap-2 pt-2">
                    {analysis.status === "completed" && (
                      <Button
                        size="sm"
                        className="flex-1"
                        onClick={(e) => {
                          e.stopPropagation();
                          setLocation(`/analysis/${analysis.id}`);
                        }}
                      >
                        查看详情
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (confirm("确定要删除这条分析记录吗？")) {
                          deleteMutation.mutate({ id: analysis.id });
                        }
                      }}
                      disabled={deleteMutation.isPending}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
