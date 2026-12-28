import { useState } from 'react';
import { ArrowLeft, Check, Copy, Download, FolderTree } from 'lucide-react';
import {
  ANDROID_AUDIT_FIXES,
  ANDROID_KIT_FILES,
  ANDROID_PROJECT_TREE,
} from '../utils/androidProject';

interface AndroidKitViewProps {
  onToast: (message: string) => void;
  onBack?: () => void;
}

export function AndroidKitView({ onToast, onBack }: AndroidKitViewProps) {
  const [selectedId, setSelectedId] = useState(ANDROID_KIT_FILES[0].id);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeFile =
    ANDROID_KIT_FILES.find((f) => f.id === selectedId) || ANDROID_KIT_FILES[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopiedId(activeFile.id);
      onToast(`Copied ${activeFile.targetPath}`);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      onToast('Copy failed. Select the text manually.');
    }
  };

  const handleDownload = () => {
    const blob = new Blob([activeFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const cleanName = activeFile.filename.split('/').pop() || activeFile.filename;
    const link = document.createElement('a');
    link.href = url;
    link.download = cleanName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    onToast(`Downloaded ${cleanName}`);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-3xl">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#06223b] sm:text-3xl dark:text-[#eaf6ff]">
            Alosh Web Android APK Kit
          </h1>
          <p className="mt-2 text-xs leading-relaxed font-medium text-[#0c3b61] sm:text-sm dark:text-[#9bc4e2]">
            On web browsers, Facebook, Messenger, WhatsApp, Instagram, Google &amp; YouTube block iframe embedding. Compile these updated files for <span className="font-mono font-bold text-[#06223b] dark:text-[#eaf6ff]">com.alosh132.web132</span> in Android Studio so every site opens directly inside Alosh Web.
          </p>
        </div>

        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="btn-3d btn-3d-surface inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-4 text-xs font-bold"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section
          aria-labelledby="audit-fixes-heading"
          className="lg:col-span-7"
        >
          <h2
            id="audit-fixes-heading"
            className="mb-3 text-sm font-bold text-[#06223b] dark:text-[#eaf6ff]"
          >
            What&apos;s Fixed in This APK Build
          </h2>
          <ul className="divide-y divide-[#06223b]/15 border-t border-b border-[#06223b]/15 dark:divide-[#eaf6ff]/12 dark:border-[#eaf6ff]/12">
            {ANDROID_AUDIT_FIXES.map((fix) => (
              <li key={fix.id} className="py-3.5">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={`font-bold ${
                      fix.severity === 'Required'
                        ? 'text-[#991b1b] dark:text-amber-300'
                        : 'text-[#06223b] dark:text-[#55b9f3]'
                    }`}
                  >
                    {fix.severity}
                  </span>
                  <span aria-hidden="true" className="text-[#0c3b61] dark:text-[#9bc4e2]">·</span>
                  <span className="font-mono font-semibold text-[#0c3b61] dark:text-[#9bc4e2]">
                    {fix.file}
                  </span>
                </div>
                <p className="mt-1 text-sm font-bold text-[#06223b] dark:text-[#eaf6ff]">
                  {fix.issue}
                </p>
                <p className="mt-1 text-xs leading-relaxed font-medium text-[#0c3b61] dark:text-[#9bc4e2]">
                  {fix.resolution}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section
          aria-labelledby="folder-map-heading"
          className="lg:col-span-5"
        >
          <h2
            id="folder-map-heading"
            className="mb-3 flex items-center gap-2 text-sm font-bold text-[#06223b] dark:text-[#eaf6ff]"
          >
            <FolderTree className="h-4 w-4 text-[#082947] dark:text-[#55b9f3]" aria-hidden="true" />
            <span>Android Studio Folder Layout</span>
          </h2>
          <pre className="neu-inset-panel overflow-x-auto rounded-2xl p-4 font-mono text-xs leading-relaxed text-[#06223b] dark:text-[#eaf6ff]">
            {ANDROID_PROJECT_TREE}
          </pre>
        </section>
      </div>

      <section aria-labelledby="ready-files-heading" className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="tablist"
            aria-label="Android kit files"
            className="tray-3d flex flex-wrap items-center gap-1.5 rounded-xl p-1.5"
          >
            {ANDROID_KIT_FILES.map((file) => {
              const isSelected = file.id === activeFile.id;
              return (
                <button
                  key={file.id}
                  role="tab"
                  type="button"
                  aria-selected={isSelected}
                  onClick={() => setSelectedId(file.id)}
                  className={`btn-3d min-h-[36px] shrink-0 cursor-pointer whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold ${
                    isSelected
                      ? 'btn-3d-segment-active'
                      : 'btn-3d-segment-idle'
                  }`}
                >
                  {file.filename}
                </button>
              );
            })}
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopy}
              className="btn-3d btn-3d-surface inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 text-xs font-bold"
            >
              {copiedId === activeFile.id ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy File</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="btn-3d btn-3d-primary inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-4 text-xs font-bold"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Download {activeFile.filename}</span>
            </button>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-[#06223b]/20 bg-[#081521]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0e2336] px-4 py-2.5 text-xs text-[#eaf6ff]">
            <span className="font-mono font-semibold">{activeFile.targetPath}</span>
            <span className="text-[#9bc4e2]">{activeFile.status}</span>
          </div>
          <p className="border-b border-white/10 bg-[#0e2336]/70 px-4 py-2 text-xs text-[#9bc4e2]">
            {activeFile.description}
          </p>
          <pre className="max-h-[420px] overflow-auto p-4 font-mono text-xs leading-relaxed text-[#eaf6ff]">
            {activeFile.content}
          </pre>
        </div>
      </section>
    </div>
  );
}
