import { Copy, Download, Share2, Link2, Check } from 'lucide-react';
import { useState } from 'react';
import { copyText, downloadDataUrl } from '../utils/clipboard';
import { useToast } from '../context/ToastContext';

/** QR card + Copy URL / Download QR / Share, as in the reference "Send QR & Link" screen. */
export default function QrPanel({ image, url, title, caption, filename = 'review-qr.png' }) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);

  const copyUrl = async () => {
    if (await copyText(url)) {
      setCopied(true);
      toast.success('Review link copied');
      setTimeout(() => setCopied(false), 1800);
    } else toast.error('Could not copy. Select the link and copy it manually.');
  };

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: title || 'Leave a review', text: 'Leave us a quick review', url });
      } catch {
        /* user cancelled */
      }
    } else copyUrl();
  };

  return (
    <div className="qr-panel">
      <div className="qr-card">
        {title && <h2 className="qr-title">{title}</h2>}
        <div className="qr-frame">
          {image ? <img src={image} alt={`QR code for ${title || 'review page'}`} /> : <div className="skeleton square" />}
        </div>
        {caption && <p className="qr-caption">{caption}</p>}
        <button type="button" className="url-chip" onClick={copyUrl} aria-label="Copy review link">
          <Link2 size={16} />
          <span>{url}</span>
          {copied ? <Check size={16} /> : <Copy size={16} />}
        </button>
      </div>

      <div className="tri-actions">
        <button type="button" onClick={copyUrl}><Copy size={20} /><span>Copy URL</span></button>
        <button type="button" onClick={() => image && downloadDataUrl(image, filename)} disabled={!image}><Download size={20} /><span>Download QR</span></button>
        <button type="button" onClick={share}><Share2 size={20} /><span>Share</span></button>
      </div>
    </div>
  );
}
