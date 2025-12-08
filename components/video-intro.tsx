"use client"

import { useEffect, useRef, useState } from "react"

interface VideoIntroProps {
  onComplete: () => void
  onSkip: () => void
}

export default function VideoIntro({ onComplete, onSkip }: VideoIntroProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoLoaded, setVideoLoaded] = useState(false);
  const [needsInteraction, setNeedsInteraction] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    // Set video properties for mobile compatibility
    video.muted = true;
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', '');
    video.setAttribute('x5-playsinline', '');
    video.preload = 'auto';
    // Start loading immediately
    video.load();

    const handleLoadedMetadata = () => {
      // Video metadata loaded - can show video now
      setVideoLoaded(true);
    };

    const handleLoadedData = () => {
      setVideoLoaded(true);
      // Try to play automatically
      video.play()
        .then(() => {
          setIsPlaying(true);
        })
        .catch(() => {
          setNeedsInteraction(true);
        });
    };

    const handleCanPlay = () => {
      if (!videoLoaded) {
        setVideoLoaded(true);
      }
      // Try to play as soon as we can
      if (!isPlaying) {
        video.play().catch(() => {
          setNeedsInteraction(true);
        });
      }
    };

    const handleCanPlayThrough = () => {
      // Enough data loaded to play through
      setVideoLoaded(true);
      if (!isPlaying) {
        video.play().catch(() => {
          setNeedsInteraction(true);
        });
      }
    };

    const handlePlay = () => {
      setIsPlaying(true);
      setNeedsInteraction(false);
    };

    const handleError = () => {
      // If video fails to load, just mark as loaded so user can skip
      setVideoLoaded(true);
    };

    // Very short timeout - allow skip almost immediately
    const loadingTimeout = setTimeout(() => {
      if (!videoLoaded) {
        console.log("Video loading timeout, allowing skip");
        setVideoLoaded(true);
      }
    }, 500); // 0.5 second timeout - allow skip almost immediately

    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    video.addEventListener('loadeddata', handleLoadedData);
    video.addEventListener('canplay', handleCanPlay);
    video.addEventListener('canplaythrough', handleCanPlayThrough);
    video.addEventListener('play', handlePlay);
    video.addEventListener('playing', handlePlay);
    video.addEventListener('error', handleError);

    // Try autoplay on user interaction
    const handleUserInteraction = async () => {
      if (!isPlaying && video.readyState >= 2) {
        try {
          await video.play();
          setIsPlaying(true);
          setNeedsInteraction(false);
        } catch (error) {
          setNeedsInteraction(true);
        }
      }
    };

    const events = ['touchstart', 'click'];
    events.forEach(event => {
      document.addEventListener(event, handleUserInteraction, { once: true, passive: true });
    });

    return () => {
      clearTimeout(loadingTimeout);
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('loadeddata', handleLoadedData);
      video.removeEventListener('canplay', handleCanPlay);
      video.removeEventListener('canplaythrough', handleCanPlayThrough);
      video.removeEventListener('play', handlePlay);
      video.removeEventListener('playing', handlePlay);
      video.removeEventListener('error', handleError);
      events.forEach(event => {
        document.removeEventListener(event, handleUserInteraction);
      });
    };
  }, [videoLoaded, isPlaying]);

  const handleManualPlay = async (e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
    const video = videoRef.current;
    if (video) {
      try {
        video.muted = true;
        await video.play();
        setIsPlaying(true);
        setNeedsInteraction(false);
      } catch (error) {
        console.error("Manual play failed:", error);
      }
    }
  };

  const handleContainerClick = (e: React.MouseEvent | React.TouchEvent) => {
    // Allow skip anytime - don't wait for video to play
    onSkip();
  };

  return (
    <div 
      className="fixed inset-0 bg-black flex items-center justify-center z-[9999]"
      onClick={handleContainerClick}
      onTouchEnd={handleContainerClick}
      style={{ cursor: isPlaying && videoLoaded ? 'pointer' : 'default' }}
    >
      <video 
        ref={videoRef}
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        playsInline={true}
        muted={true}
        autoPlay={true}
        onEnded={onComplete}
        preload="auto"
        disablePictureInPicture
        loop={false}
        style={{ minWidth: '100%', minHeight: '100%', width: '100%', height: '100%' }}
      >
        <source src="/engagement-video.mp4" type="video/mp4" />
        Your browser does not support the video tag.
      </video>

      {/* Skip Button - Always show (allow immediate skip) */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          onSkip();
        }}
        className="absolute top-4 right-4 md:top-8 md:right-8 z-50 px-4 py-2 bg-black/60 backdrop-blur-sm text-white rounded-full text-sm font-medium hover:bg-black/80 transition-all active:scale-95"
      >
        Skip
      </button>

      {/* Loading indicator - hide quickly or when loaded */}
      {!videoLoaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-black z-40">
          <div className="flex flex-col items-center gap-4">
            <div className="w-12 h-12 border-4 border-white/30 border-t-white rounded-full animate-spin"></div>
            <p className="text-white text-sm">Loading video...</p>
            <p className="text-white/70 text-xs mt-2">You can skip anytime</p>
          </div>
        </div>
      )}

      {/* Play button if autoplay failed */}
      {videoLoaded && needsInteraction && !isPlaying && (
        <div 
          className="absolute inset-0 flex items-center justify-center bg-black/70 z-40"
          onClick={(e) => {
            e.stopPropagation();
            handleManualPlay(e);
          }}
          onTouchStart={(e) => {
            e.stopPropagation();
            handleManualPlay(e);
          }}
        >
          <button
            className="flex flex-col items-center gap-4 px-8 py-6 bg-black/80 backdrop-blur-sm rounded-full text-white hover:bg-black/90 transition-all active:scale-95"
            onClick={(e) => {
              e.stopPropagation();
              handleManualPlay(e);
            }}
          >
            <svg 
              className="w-16 h-16 md:w-20 md:h-20 text-white" 
              fill="currentColor" 
              viewBox="0 0 24 24"
            >
              <path d="M8 5v14l11-7z"/>
            </svg>
            <span className="text-lg font-medium">Tap to Play Video</span>
          </button>
        </div>
      )}

    </div>
  );
}
