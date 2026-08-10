"use client";

import { useEffect, useRef, useState } from "react";

const PLAYLIST_ID = "PLVCunFqPPOVTI9BNs-_IQwUlxU3A1ctu_";

type Track = { id: string; title: string };

type Player = {
  cuePlaylist: (options: { list: string; listType: "playlist"; index: number }) => void;
  loadPlaylist: (options: { list: string; listType: "playlist"; index: number }) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  nextVideo: () => void;
  previousVideo: () => void;
  playVideoAt: (index: number) => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  setLoop: (value: boolean) => void;
  getPlaylist: () => string[] | undefined;
  getPlaylistIndex: () => number;
  getVideoData: () => { title?: string };
  destroy: () => void;
};

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement,
        options: {
          height: string;
          width: string;
          playerVars: Record<string, string | number>;
          events: {
            onReady: (event: { target: Player }) => void;
            onStateChange: (event: { data: number; target: Player }) => void;
          };
        },
      ) => Player;
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

function formatTime(seconds: number) {
  if (isNaN(seconds) || seconds <= 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

export default function Home() {
  const playerMount = useRef<HTMLDivElement>(null);
  const player = useRef<Player | null>(null);
  const talkAudio = useRef<HTMLAudioElement>(null);

  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [talkPlaying, setTalkPlaying] = useState(false);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [selectedTrack, setSelectedTrack] = useState(0);
  const [currentTitle, setCurrentTitle] = useState("Playlist load ho rahi hai...");

  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const readPlaylist = async (target: Player) => {
      let ids = target.getPlaylist();

      let attempts = 0;
      while ((!ids || ids.length === 0) && attempts < 10) {
        await new Promise((resolve) => setTimeout(resolve, 500));
        if (cancelled) return;
        ids = target.getPlaylist();
        attempts++;
      }

      if (!ids || ids.length === 0) {
        setCurrentTitle("Playlist load nahi ho paayi");
        return;
      }

      const playlist = await Promise.all(
        ids.map(async (id, index) => {
          try {
            const response = await fetch(
              `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${id}&format=json`,
            );
            const data = (await response.json()) as { title?: string };
            return { id, title: data.title || `Song ${index + 1}` };
          } catch {
            return { id, title: `Song ${index + 1}` };
          }
        }),
      );

      if (cancelled) return;

      const currentIndex = target.getPlaylistIndex();
      const safeIndex = currentIndex >= 0 ? currentIndex : 0;
      setTracks(playlist);
      setSelectedTrack(safeIndex);
      setCurrentTitle(
        target.getVideoData().title || playlist[safeIndex]?.title || playlist[0]?.title || "Playlist Ready"
      );
    };

    const createPlayer = () => {
      if (!window.YT || !playerMount.current || player.current) return;

      player.current = new window.YT.Player(playerMount.current, {
        height: "200",
        width: "200",
        playerVars: {
          listType: "playlist",
          list: PLAYLIST_ID,
          controls: 0,
          disablekb: 1,
          fs: 0,
          modestbranding: 1,
          playsinline: 1,
          rel: 0,
          loop: 1,
        },
        events: {
          onReady: ({ target }) => {
            target.setLoop(true);
            setReady(true);
            void readPlaylist(target);
          },
          onStateChange: ({ data, target }) => {
            setPlaying(data === 1);

            if (data === 1 || data === 5 || data === 0) {
              const index = target.getPlaylistIndex();
              if (index >= 0) {
                setSelectedTrack(index);
              }
              const title = target.getVideoData()?.title;
              if (title) {
                setCurrentTitle(title);
              }
            }
          },
        },
      });
    };

    if (window.YT?.Player) {
      createPlayer();
    } else {
      window.onYouTubeIframeAPIReady = createPlayer;

      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
        const script = document.createElement("script");
        script.src = "https://www.youtube.com/iframe_api";
        document.body.appendChild(script);
      }
    }

    return () => {
      cancelled = true;
      player.current?.destroy();
      player.current = null;
    };
  }, []);

  // Update seekbar time dynamically
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (playing && player.current) {
      interval = setInterval(() => {
        if (player.current) {
          setCurrentTime(player.current.getCurrentTime() || 0);
          setDuration(player.current.getDuration() || 0);
        }
      }, 500);
    }
    return () => clearInterval(interval);
  }, [playing]);

  const toggleTalk = async () => {
    if (!talkAudio.current) return;

    if (talkAudio.current.paused) {
      try {
        await talkAudio.current.play();
        setTalkPlaying(true);
      } catch {
        alert("Mistri abhi aaram kar rhe hain😴");
      }
    } else {
      talkAudio.current.pause();
      setTalkPlaying(false);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTime = Number(e.target.value);
    setCurrentTime(newTime);
    player.current?.seekTo(newTime, true);
  };

  return (
    <main className="worksite">
      <div className="grain" aria-hidden="true" />

      <section className="scene" id="home">
        <div className="scene-shade" aria-hidden="true" />

        <a className="brand clean-brand" href="#home" aria-label="Dihadi home">
          DIHADI<span>®</span>
        </a>

        <a
          className="playlist-link"
          href={`https://www.youtube.com/playlist?list=${PLAYLIST_ID}`}
          target="_blank"
          rel="noreferrer"
        >
          OPEN PLAYLIST ↗
        </a>

        <button className="site-talk" onClick={toggleTalk}>
          <span>{talkPlaying ? "Ⅱ" : "◖"}</span>
          {talkPlaying ? "बातचीत रोक दो" : "साइट की बात सुनो"}
        </button>

        <div className="scene-copy">
          <h1 className="site-title">
            ईंट पे ईंट,<br />
            <strong>कानों में संगीत</strong>
          </h1>
        </div>

        <aside className="scene-note">ईंट · मसाला · मेहनत</aside>

        <div className="youtube-hidden" ref={playerMount} />
        <audio ref={talkAudio} src="/audio/site-talk.mp3" onEnded={() => setTalkPlaying(false)} />

        <div className="dihadi-player">
          {/* Top Row: Track Title & Control Buttons */}
          <div className="player-top">
            <div className="track-select-wrap">
              <span className="track-label">अब बज रहा है</span>

              {/* Custom Styled Dropdown */}
              <div className="custom-dropdown">
                <button
                  type="button"
                  className="dropdown-trigger"
                  onClick={() => ready && setIsDropdownOpen(!isDropdownOpen)}
                  disabled={!ready || tracks.length === 0}
                >
                  <span className="dropdown-title">
                    {tracks[selectedTrack] ? `${selectedTrack + 1}. ${tracks[selectedTrack].title}` : currentTitle}
                  </span>
                  <span className={`dropdown-arrow ${isDropdownOpen ? "open" : ""}`}>⌵</span>
                </button>

                {isDropdownOpen && (
                  <div className="dropdown-menu">
                    {tracks.map((track, index) => (
                      <button
                        key={`${track.id}-${index}`}
                        type="button"
                        className={`dropdown-item ${selectedTrack === index ? "active" : ""}`}
                        onClick={() => {
                          setSelectedTrack(index);
                          player.current?.playVideoAt(index);
                          setIsDropdownOpen(false);
                        }}
                      >
                        <span className="track-no">{index + 1}.</span> {track.title}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="player-buttons">
              <button disabled={!ready} onClick={() => player.current?.previousVideo()} aria-label="Previous song">
                ◀◀
              </button>
              <button
                className="main-play"
                disabled={!ready}
                onClick={() => (playing ? player.current?.pauseVideo() : player.current?.playVideo())}
                aria-label={playing ? "Pause song" : "Play song"}
              >
                {playing ? "Ⅱ" : "▶"}
              </button>
              <button disabled={!ready} onClick={() => player.current?.nextVideo()} aria-label="Next song">
                ▶▶
              </button>
            </div>
          </div>

          {/* Bottom Row: Seek Bar & Duration display */}
          <div className="progress-container">
            <span className="time-display">{formatTime(currentTime)}</span>
            <input
              type="range"
              min={0}
              max={duration || 100}
              value={currentTime}
              onChange={handleSeek}
              className="seek-slider"
              disabled={!ready}
            />
            <span className="time-display">{formatTime(duration)}</span>
          </div>
        </div>
      </section>
    </main>
  );
}