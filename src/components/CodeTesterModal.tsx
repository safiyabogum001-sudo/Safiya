import { useState, useEffect } from 'react';
import {
  Code2,
  DollarSign,
  Eye,
  Maximize2,
  Monitor,
  Play,
  RotateCcw,
  Smartphone,
  Tablet,
  Video,
} from 'lucide-react';

interface CodeTesterModalProps {
  open: boolean;
  onClose: () => void;
  onToast: (msg: string) => void;
}

const DEFAULT_HTML_CODE = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Alosh Live Code Preview</title>
    <style>
        body {
            font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
            background: linear-gradient(135deg, #06223b, #0d3a61);
            color: #f2faff;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
            margin: 0;
            padding: 20px;
            text-align: center;
        }
        .card {
            background: rgba(85, 185, 243, 0.12);
            border: 1px solid rgba(85, 185, 243, 0.3);
            backdrop-filter: blur(12px);
            border-radius: 24px;
            padding: 32px;
            max-width: 440px;
            box-shadow: 0 12px 30px rgba(0,0,0,0.3);
        }
        h1 { color: #55b9f3; font-size: 24px; margin-bottom: 12px; }
        p { font-size: 14px; color: #9bc4e2; line-height: 1.6; }
        .btn {
            background: #ffea00;
            color: #06223b;
            font-weight: 700;
            border: none;
            padding: 12px 24px;
            border-radius: 14px;
            cursor: pointer;
            margin-top: 20px;
            transition: transform 0.2s;
        }
        .btn:hover { transform: scale(1.05); }
    </style>
</head>
<body>
    <div class="card">
        <h1>Alosh Web Sandbox</h1>
        <p>Edit HTML, CSS or JavaScript in the tester above and watch your app or website run live across Mobile, Tablet, and Desktop views instantly!</p>
        <button class="btn" onclick="alert('Hello from Alosh Web Code Tester!')">Click Me</button>
    </div>
</body>
</html>`;

export function CodeTesterModal({ open, onClose, onToast }: CodeTesterModalProps) {
  const [code, setCode] = useState(DEFAULT_HTML_CODE);
  const [viewMode, setViewMode] = useState<'mobile' | 'tablet' | 'desktop'>('mobile');
  const [iframeKey, setIframeKey] = useState(0);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleRun = () => {
    setIframeKey((prev) => prev + 1);
    onToast('Live preview updated.');
  };

  const handleReset = () => {
    setCode(DEFAULT_HTML_CODE);
    setIframeKey((prev) => prev + 1);
    onToast('Reset to default template.');
  };

  const getContainerWidthClass = () => {
    switch (viewMode) {
      case 'mobile':
        return 'w-[360px] h-[640px] max-w-full';
      case 'tablet':
        return 'w-[768px] h-[600px] max-w-full';
      case 'desktop':
      default:
        return 'w-full h-[600px]';
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="code-tester-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06223b]/65 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
    >
      <div
        className="neu-board flex max-h-[94dvh] w-full max-w-5xl flex-col rounded-[28px] p-4 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#06223b]/15 pb-3.5 dark:border-[#eaf6ff]/12">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#082947] text-[#ffea00] shadow-md dark:bg-[#55b9f3] dark:text-[#051c31]">
              <Code2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="code-tester-title"
                className="font-display text-lg font-bold text-[#06223b] dark:text-[#eaf6ff]"
              >
                Alosh Code Tester & Live Sandbox
              </h2>
              <p className="text-[11px] font-semibold text-[#0c3b61] dark:text-[#9bc4e2]">
                Test HTML, CSS, JS code instantly across Mobile, Tablet & Desktop viewports
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="tray-3d flex items-center gap-1 rounded-xl p-1">
              <button
                type="button"
                onClick={() => setViewMode('mobile')}
                className={`btn-3d inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-bold ${
                  viewMode === 'mobile' ? 'btn-3d-segment-active' : 'btn-3d-segment-idle'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Mobile</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('tablet')}
                className={`btn-3d inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-bold ${
                  viewMode === 'tablet' ? 'btn-3d-segment-active' : 'btn-3d-segment-idle'
                }`}
              >
                <Tablet className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Tablet</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('desktop')}
                className={`btn-3d inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-bold ${
                  viewMode === 'desktop' ? 'btn-3d-segment-active' : 'btn-3d-segment-idle'
                }`}
              >
                <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Desktop</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="btn-3d btn-3d-surface inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-3 text-xs font-bold"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Reset</span>
            </button>
            <button
              type="button"
              onClick={handleRun}
              className="btn-3d btn-3d-primary inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-4 text-xs font-bold"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Run Code</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 overflow-y-auto lg:grid-cols-12">
          <div className="flex flex-col lg:col-span-6">
            <label
              htmlFor="code-editor-textarea"
              className="mb-1.5 text-xs font-bold text-[#06223b] dark:text-[#eaf6ff]"
            >
              HTML / CSS / JS Source Editor
            </label>
            <textarea
              id="code-editor-textarea"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="input-recessed min-h-[280px] w-full flex-1 rounded-2xl p-3.5 font-mono text-xs leading-relaxed text-[#06223b] focus:outline-none dark:text-[#eaf6ff] lg:min-h-[420px]"
              spellCheck="false"
            />
          </div>

          <div className="flex flex-col items-center justify-center lg:col-span-6">
            <div className="mb-1.5 flex w-full items-center justify-between">
              <span className="text-xs font-bold text-[#06223b] dark:text-[#eaf6ff]">
                Live Preview Viewport ({viewMode})
              </span>
              <span className="text-[10px] font-semibold text-[#0c3b61] dark:text-[#9bc4e2]">
                Sandboxed Sandbox
              </span>
            </div>
            <div className="flex w-full flex-1 items-center justify-center rounded-2xl bg-[#081521]/10 p-2 dark:bg-black/30">
              <div
                className={`overflow-hidden rounded-2xl border-2 border-[#06223b]/20 bg-white shadow-xl transition-all duration-300 dark:border-[#55b9f3]/30 dark:bg-black ${getContainerWidthClass()}`}
              >
                <iframe
                  key={iframeKey}
                  srcDoc={code}
                  title="Alosh Live Preview Sandbox"
                  className="h-full w-full border-0"
                  sandbox="allow-scripts allow-modals"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
