import { useEffect, useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const ANDROID_APK_URL = (
  import.meta.env.VITE_ANDROID_APK_URL as string | undefined
)?.trim();
const IOS_APP_URL = (
  import.meta.env.VITE_IOS_APP_URL as string | undefined
)?.trim();

export function DownloadAppButtons() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(
    null
  );
  const [guide, setGuide] = useState<'android' | 'ios' | null>(null);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setDeferred(null);
      setGuide(null);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const handleAndroidClick = async () => {
    if (ANDROID_APK_URL) {
      const link = document.createElement('a');
      link.href = ANDROID_APK_URL;
      link.download = 'TrimPlate.apk';
      link.rel = 'noopener noreferrer';
      link.click();
      return;
    }

    if (deferred) {
      await deferred.prompt();
      try {
        await deferred.userChoice;
      } finally {
        setDeferred(null);
      }
      return;
    }

    setGuide((prev) => (prev === 'android' ? null : 'android'));
  };

  const handleIosClick = () => {
    if (IOS_APP_URL) {
      window.open(IOS_APP_URL, '_blank', 'noopener,noreferrer');
      return;
    }
    setGuide((prev) => (prev === 'ios' ? null : 'ios'));
  };

  return (
    <div className="download-app-section">
      <div className="download-app-label">Get the mobile app</div>
      <div className="download-btn-row">
        <button
          type="button"
          className="btn btn-outline download-platform-btn"
          onClick={handleAndroidClick}
        >
          <Smartphone size={17} color="var(--primary)" />
          <span className="download-btn-text">
            <span className="download-btn-sub">
              {ANDROID_APK_URL ? 'Download APK' : 'Install for'}
            </span>
            <span className="download-btn-main">Android</span>
          </span>
          <Download size={15} className="download-btn-icon" />
        </button>

        <button
          type="button"
          className="btn btn-outline download-platform-btn"
          onClick={handleIosClick}
        >
          <Share size={17} color="var(--primary)" />
          <span className="download-btn-text">
            <span className="download-btn-sub">
              {IOS_APP_URL ? 'Get on' : 'Install for'}
            </span>
            <span className="download-btn-main">iOS</span>
          </span>
          <Download size={15} className="download-btn-icon" />
        </button>
      </div>

      {guide === 'android' && (
        <div className="card-subtle download-guide" role="region" aria-label="Android install instructions">
          <div className="download-guide-head">
            <strong>Install TrimPlate on Android</strong>
            <button
              type="button"
              className="download-guide-close"
              aria-label="Close instructions"
              onClick={() => setGuide(null)}
            >
              <X size={15} />
            </button>
          </div>
          <ol className="download-guide-steps">
            <li>Open this page in <strong>Chrome</strong> on your Android phone.</li>
            <li>Tap the menu icon (<strong>⋮</strong>) in the top-right corner.</li>
            <li>Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li>
          </ol>
        </div>
      )}

      {guide === 'ios' && (
        <div className="card-subtle download-guide" role="region" aria-label="iOS install instructions">
          <div className="download-guide-head">
            <strong>Install TrimPlate on iPhone / iPad</strong>
            <button
              type="button"
              className="download-guide-close"
              aria-label="Close instructions"
              onClick={() => setGuide(null)}
            >
              <X size={15} />
            </button>
          </div>
          <ol className="download-guide-steps">
            <li>Open this page in <strong>Safari</strong> on your iPhone or iPad.</li>
            <li>Tap the <strong>Share</strong> icon at the bottom of the screen.</li>
            <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
          </ol>
        </div>
      )}
    </div>
  );
}
