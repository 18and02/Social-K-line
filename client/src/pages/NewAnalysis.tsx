import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { Upload, Loader2, ArrowLeft, FileText, AlertCircle } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useState } from "react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

export default function NewAnalysis() {
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const [title, setTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [fileContent, setFileContent] = useState<string>("");
  const [uploading, setUploading] = useState(false);
  const [analysisMode, setAnalysisMode] = useState<"fast" | "full">("fast");

  const uploadMutation = trpc.analysis.uploadChatFile.useMutation({
    onSuccess: (data) => {
      toast.success("文件上传成功，正在分析中...");
      setLocation("/dashboard");
    },
    onError: (error) => {
      toast.error(`上传失败: ${error.message}`);
      setUploading(false);
    },
  });

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    // 验证文件类型
    const ext = selectedFile.name.toLowerCase().substring(selectedFile.name.lastIndexOf('.'));
    if (!['.txt', '.json'].includes(ext)) {
      toast.error("不支持的文件格式，请上传.txt或.json文件");
      return;
    }

    // 验证文件大小
    const maxSize = 16 * 1024 * 1024; // 16MB
    if (selectedFile.size > maxSize) {
      toast.error(`文件大小超过限制（最大16MB），当前文件大小: ${(selectedFile.size / 1024 / 1024).toFixed(2)}MB`);
      return;
    }

    setFile(selectedFile);

    // 读取文件内容
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setFileContent(content);
    };
    reader.onerror = () => {
      toast.error("文件读取失败");
      setFile(null);
    };
    reader.readAsText(selectedFile);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!file || !fileContent) {
      toast.error("请先选择文件");
      return;
    }

    setUploading(true);

    uploadMutation.mutate({
      fileName: file.name,
      fileSize: file.size,
      fileContent,
      title: title || `聊天记录分析 - ${new Date().toLocaleDateString()}`,
      analysisMode,
    });
  };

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
            <CardDescription>请先登录以创建分析</CardDescription>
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
          <h1 className="text-xl font-bold">创建新分析</h1>
        </div>
      </header>

      {/* Content */}
      <main className="container py-8">
        <Card className="max-w-2xl mx-auto">
          <CardHeader>
            <CardTitle>上传微信聊天记录</CardTitle>
            <CardDescription>
              支持.txt和.json格式，文件大小不超过16MB
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="title">分析标题（可选）</Label>
                <Input
                  id="title"
                  placeholder="例如：与张三的聊天分析"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  disabled={uploading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="file">聊天记录文件</Label>
                <div className="border-2 border-dashed rounded-lg p-8 text-center hover:border-primary/50 transition-colors">
                  {file ? (
                    <div className="space-y-4">
                      <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
                        <FileText className="w-8 h-8 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium">{file.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {(file.size / 1024).toFixed(2)} KB
                        </p>
                        {file.size > 1024 * 1024 && (
                          <p className="text-sm text-orange-600 mt-1">
                            大文件分析需要较长时间，预计 {Math.ceil(file.size / (1024 * 1024))} 分钟
                          </p>
                        )}
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setFile(null);
                          setFileContent("");
                        }}
                        disabled={uploading}
                      >
                        更换文件
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
                        <Upload className="w-8 h-8 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium">点击选择文件或拖拽到此处</p>
                        <p className="text-sm text-muted-foreground mt-1">
                          支持 .txt 和 .json 格式
                        </p>
                      </div>
                      <Input
                        id="file"
                        type="file"
                        accept=".txt,.json"
                        onChange={handleFileChange}
                        disabled={uploading}
                        className="max-w-xs mx-auto"
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-3">
                <Label>分析模式</Label>
                <RadioGroup value={analysisMode} onValueChange={(value) => setAnalysisMode(value as "fast" | "full")} disabled={uploading}>
                  <div className="flex items-start space-x-3 rounded-lg border p-4 hover:bg-accent/50 transition-colors">
                    <RadioGroupItem value="fast" id="fast" className="mt-0.5" />
                    <div className="flex-1">
                      <Label htmlFor="fast" className="font-medium cursor-pointer">
                        快速分析（推荐）
                      </Label>
                      <p className="text-sm text-muted-foreground mt-1">
                        智能采样分析，根据文件大小自动调整采样数量，1-3分钟完成
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-3 rounded-lg border p-4 hover:bg-accent/50 transition-colors">
                    <RadioGroupItem value="full" id="full" className="mt-0.5" />
                    <div className="flex-1">
                      <Label htmlFor="full" className="font-medium cursor-pointer">
                        完整分析
                      </Label>
                      <p className="text-sm text-muted-foreground mt-1">
                        分析最多2000条消息，10-20分钟完成，结果更详细准确
                      </p>
                    </div>
                  </div>
                </RadioGroup>
              </div>

              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  <strong>文件格式说明：</strong>
                  <ul className="mt-2 space-y-1 text-sm">
                    <li>• TXT格式：每条消息格式为 “时间 发送者\n消息内容”</li>
                    <li>• JSON格式：包含messages数组，每个元素有sender、content、timestamp字段</li>
                  </ul>
                </AlertDescription>
              </Alert>

              <div className="flex gap-4">
                <Button
                  type="submit"
                  className="flex-1"
                  disabled={!file || uploading}
                >
                  {uploading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      上传中...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4 mr-2" />
                      开始分析
                    </>
                  )}
                </Button>
                <Link href="/dashboard">
                  <Button type="button" variant="outline" disabled={uploading}>
                    取消
                  </Button>
                </Link>
              </div>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
