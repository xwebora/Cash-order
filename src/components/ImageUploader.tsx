import React, { useRef, useState } from 'react';
import { Upload, Link as LinkIcon, Trash2, Image as ImageIcon } from 'lucide-react';
import { processImageFile } from '../data/cmsStore';

interface ImageUploaderProps {
  label: string;
  value: string;
  mode: 'logo' | 'product' | 'cover';
  onChange: (nextUrl: string) => void;
  onFileDataUrl?: (rawDataUrl: string) => void;
  helperText?: string;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({
  label,
  value,
  mode,
  onChange,
  onFileDataUrl,
  helperText,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    if (onFileDataUrl && file.type !== 'image/svg+xml') {
      setIsProcessing(true);
      try {
        const rawDataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('تعذر قراءة الصورة'));
          reader.readAsDataURL(file);
        });
        onFileDataUrl(rawDataUrl);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'تعذر قراءة الصورة');
      } finally {
        setIsProcessing(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
      return;
    }

    setIsProcessing(true);
    try {
      const optimized = await processImageFile(file, mode);
      onChange(optimized);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر معالجة الصورة');
    } finally {
      setIsProcessing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-neutral-800">{label}</span>
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="inline-flex items-center gap-1 text-[11px] text-red-600 hover:text-red-700 cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
            <span>إزالة</span>
          </button>
        )}
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 p-3 rounded-xl border border-neutral-200 bg-[#FAF9F7]">
        {/* Preview box */}
        <div
          className={`shrink-0 rounded-lg border border-neutral-200 flex items-center justify-center overflow-hidden ${
            mode === 'logo'
              ? 'w-24 h-16 bg-white p-2'
              : mode === 'cover'
                ? 'w-28 h-20 bg-neutral-100'
                : 'w-20 h-20 bg-white p-1.5'
          }`}
        >
          {value ? (
            <img
              src={value}
              alt={label}
              referrerPolicy="no-referrer"
              className={`w-full h-full ${
                mode === 'cover' ? 'object-cover' : 'object-contain'
              }`}
            />
          ) : (
            <ImageIcon className="w-6 h-6 text-neutral-300" />
          )}
        </div>

        {/* Upload & URL Controls */}
        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isProcessing}
              className="h-9 px-3.5 rounded-lg bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{isProcessing ? 'جارٍ المعالجة...' : 'رفع من الجهاز'}</span>
            </button>

            {helperText && (
              <span className="text-[11px] text-neutral-500">{helperText}</span>
            )}
          </div>

          <div className="relative">
            <LinkIcon className="w-3.5 h-3.5 text-neutral-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              dir="ltr"
              value={value.startsWith('data:') ? '' : value}
              onChange={(e) => onChange(e.target.value)}
              placeholder={
                value.startsWith('data:')
                  ? 'تم رفع الصورة محلياً (أو ألصق رابطاً بديلاً هنا)'
                  : 'أو ألصق مسار / رابط الصورة (https://... أو /images/...)'
              }
              className="w-full h-9 pr-8 pl-2.5 rounded-lg border border-neutral-200 bg-white text-xs text-neutral-800 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-900"
            />
          </div>

          {errorMsg && <p className="text-[11px] text-red-600">{errorMsg}</p>}
        </div>
      </div>
    </div>
  );
};
