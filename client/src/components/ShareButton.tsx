import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Share2, Check, Copy, Loader2 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

interface ShareButtonProps {
  analysisId: number;
}

export function ShareButton({ analysisId }: ShareButtonProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  
  const createShare = trpc.analysis.createShare.useMutation({
    onSuccess: (data) => {
      // 自动复制链接
      navigator.clipboard.writeText(data.shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast.success("分享链接已生成并复制到剪贴板");
    },
    onError: (error) => {
      toast.error(error.message || "生成分享链接失败");
    },
  });

  const handleShare = () => {
    setOpen(true);
    if (!createShare.data) {
      createShare.mutate({ analysisId });
    }
  };

  const handleCopy = () => {
    if (createShare.data) {
      navigator.clipboard.writeText(createShare.data.shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast.success("链接已复制到剪贴板");
    }
  };

  return (
    <>
      <Button onClick={handleShare} variant="outline" size="sm">
        <Share2 className="w-4 h-4 mr-2" />
        分享
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>分享分析结果</DialogTitle>
            <DialogDescription>
              生成一个24小时有效的分享链接，任何人都可以通过此链接查看分析结果
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {createShare.isPending && (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            )}

            {createShare.data && (
              <>
                <div className="bg-muted p-4 rounded-lg">
                  <p className="text-sm font-mono break-all">{createShare.data.shareUrl}</p>
                </div>

                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <span>过期时间：{new Date(createShare.data.expiresAt).toLocaleString("zh-CN")}</span>
                </div>

                <Button onClick={handleCopy} className="w-full">
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 mr-2" />
                      已复制
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 mr-2" />
                      复制链接
                    </>
                  )}
                </Button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
