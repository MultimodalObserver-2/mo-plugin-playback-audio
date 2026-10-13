import { useTranslation, type PluginViewProps } from "mo-sdk";
import { useState, useEffect, useRef } from "react";

const SYNC_TOLERANCE = 150;

export function AudioView({ controls, context, settings }: PluginViewProps) {
    const { t } = useTranslation("interaction-lab-audio-playback");
    const waveformColor = (settings as any).waveformColor || "rgb(0, 255, 0)";
    const backgroundColor = (settings as any).backgroundColor || "#000000";
    const showControls = (settings as any).showControls !== false;
    const [audioData, setAudioData] = useState<{ buffer: AudioBuffer; data: Float32Array } | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [scaleX, setScaleX] = useState(0.5);
    const [scaleY, setScaleY] = useState(0.9);
    const [timeMs, setTimeMs] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const rafIdRef = useRef<number | null>(null);
    const lastRealTimeRef = useRef<number>(0);
    const timeMsRef = useRef(timeMs);

    useEffect(() => {
        timeMsRef.current = timeMs;
    }, [timeMs]);

    useEffect(() => {
        const loadAudio = async () => {
            if (!context.filePath)
                return;
            setIsLoading(true);
            setError(null);

            try {
                let finalArrayBuffer: ArrayBuffer;

                if (window.core?.fs?.readFileSync) {
                    const base64String = await window.core.fs.readFileSync(context.filePath, "base64");

                    const binaryString = window.atob(base64String as unknown as string);
                    const len = binaryString.length;
                    const bytes = new Uint8Array(len);
                    for (let i = 0; i < len; i++) {
                        bytes[i] = binaryString.charCodeAt(i);
                    }
                    finalArrayBuffer = bytes.buffer;

                } else {
                    const response = await fetch(context.filePath);
                    finalArrayBuffer = await response.arrayBuffer();
                }

                const bufferForDecoding = finalArrayBuffer.slice(0);
                const bufferForPlayback = finalArrayBuffer.slice(0);
                const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
                const decodedBuffer = await audioCtx.decodeAudioData(bufferForDecoding);

                setAudioData({
                    buffer: decodedBuffer,
                    data: decodedBuffer.getChannelData(0)
                });

                const blob = new Blob([bufferForPlayback], { type: "audio/wav" });
                const url = URL.createObjectURL(blob);

                if (audioRef.current) {
                    audioRef.current.pause();
                    URL.revokeObjectURL(audioRef.current.src);
                }

                const audio = new Audio(url);
                audio.volume = 1.0;
                audio.onended = () => {
                    setIsPlaying(false);
                };
                audioRef.current = audio;

            } catch (err: any) {
                console.error("Error cargando audio:", err);
                setError(`${t("error_loading_audio")}: ${err.message}`);
            } finally {
                setIsLoading(false);
            }
        };
        loadAudio();

        return () => {
            if (audioRef.current) {
                audioRef.current.pause();
                URL.revokeObjectURL(audioRef.current.src);
            }
        };
    }, [context.filePath, t]);

    useEffect(() => {
        const canvas = canvasRef.current;
        const container = scrollContainerRef.current;
        if (!canvas || !container || !audioData)
            return;

        const ctx = canvas.getContext("2d");
        if (!ctx)
            return;

        const samples = audioData.data;
        const totalWidth = samples.length * scaleX;
        const height = container.clientHeight || 300;
        const width = Math.min(Math.max(totalWidth, container.clientWidth), 16000);

        canvas.width = width;
        canvas.height = height;

        ctx.fillStyle = backgroundColor;
        ctx.fillRect(0, 0, width, height);

        const centerY = height / 2;
        ctx.strokeStyle = "rgba(255,255,255,0.2)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, centerY);
        ctx.lineTo(width, centerY);
        ctx.stroke();

        ctx.strokeStyle = waveformColor;
        ctx.lineWidth = 1;
        ctx.beginPath();

        const ampHeight = (height / 2) * scaleY;

        for (let i = 0; i < width; i++) {
            const dataIndex = Math.floor((i / width) * samples.length);
            if (dataIndex < samples.length) {
                const val = samples[dataIndex];
                const x = i;
                const y = centerY - (val * ampHeight);
                if (i === 0)
                    ctx.moveTo(x, y);
                else
                    ctx.lineTo(x, y);
            }
        }
        ctx.stroke();

    }, [audioData, scaleX, scaleY, backgroundColor, waveformColor]);

    useEffect(() => {
        const unsubPlay = controls.onPlay((from) => {
            if (audioRef.current) {
                audioRef.current.currentTime = from / 1000;
                audioRef.current.play().then(() => {
                    setIsPlaying(true);
                }).catch(e => console.error("Error playing:", e));
                setTimeMs(from);
                lastRealTimeRef.current = performance.now();
            }
        });

        const unsubPause = controls.onPause(() => {
            if (audioRef.current) {
                audioRef.current.pause();
                setIsPlaying(false);
            }
        });

        const unsubSeek = controls.onSeek((to) => {
            if (audioRef.current) {
                audioRef.current.currentTime = to / 1000;
                setTimeMs(to);
                updateScroll(to);
            }
        });

        const unsubSync = controls.onSync((syncTime) => {
            if (Math.abs(syncTime - timeMsRef.current) > SYNC_TOLERANCE) {
                if (audioRef.current)
                    audioRef.current.currentTime = syncTime / 1000;
                setTimeMs(syncTime);
            }
        });

        return () => {
            unsubPlay();
            unsubPause();
            unsubSeek();
            unsubSync();
        };
    }, [controls]);

    useEffect(() => {
        if (isPlaying) {
            const loop = (now: number) => {
                const delta = now - lastRealTimeRef.current;
                lastRealTimeRef.current = now;
                const newTime = timeMsRef.current + delta;

                if (audioData && newTime >= audioData.buffer.duration * 1000) {
                    setIsPlaying(false);
                } else {
                    setTimeMs(newTime);
                    updateScroll(newTime);
                    rafIdRef.current = requestAnimationFrame(loop);
                }
            };
            lastRealTimeRef.current = performance.now();
            rafIdRef.current = requestAnimationFrame(loop);
            return () => {
                if (rafIdRef.current !== null) {
                    cancelAnimationFrame(rafIdRef.current);
                    rafIdRef.current = null;
                }
            };
        } else {
            if (rafIdRef.current !== null) {
                cancelAnimationFrame(rafIdRef.current);
                rafIdRef.current = null;
            }
            return;
        }
    }, [isPlaying, audioData]);

    const updateScroll = (time: number) => {
        if (!scrollContainerRef.current || !canvasRef.current || !audioData)
            return;
        const durationMs = audioData.buffer.duration * 1000;
        if (durationMs === 0)
            return;

        const progress = time / durationMs;
        const cursorX = canvasRef.current.width * progress;

        const container = scrollContainerRef.current;
        const halfWidth = container.clientWidth / 2;

        if (cursorX > halfWidth) {
            container.scrollLeft = cursorX - halfWidth;
        } else {
            container.scrollLeft = 0;
        }
    };

    const getCursorLeft = () => {
        if (!canvasRef.current || !audioData)
            return 0;
        const durationMs = audioData.buffer.duration * 1000;
        if (durationMs <= 0)
            return 0;
        return (timeMs / durationMs) * canvasRef.current.width;
    };

    if (isLoading)
        return <div style={{ color: "#888", padding: "20px", textAlign: "center" }}>Cargando audio...</div>;

    if (error)
        return <div style={{ color: "#ff6b6b", padding: "20px", textAlign: "center" }}>{error}</div>;

    return (
        <div style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            background: "#222",
            border: "1px solid #444",
            borderRadius: "4px",
            overflow: "hidden"
        }}>

            {showControls && (
                <div style={{
                    padding: "6px 12px",
                    background: "#333",
                    display: "flex",
                    gap: "20px",
                    borderBottom: "1px solid #555",
                    alignItems: "center"
                }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <span style={{ fontSize: "11px", color: "#ccc", fontWeight: "bold" }}>AMPLITUD (Y)</span>
                        <div style={{ display: "flex", gap: "2px" }}>
                            <button onClick={() => setScaleY(s => s * 1.2)} style={btnStyle} title="Aumentar">+</button>
                            <button onClick={() => setScaleY(s => s / 1.2)} style={btnStyle} title="Reducir">-</button>
                        </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <span style={{ fontSize: "11px", color: "#ccc", fontWeight: "bold" }}>TIEMPO (X)</span>
                        <div style={{ display: "flex", gap: "2px" }}>
                            <button onClick={() => setScaleX(s => s * 1.2)} style={btnStyle} title="Zoom In">+</button>
                            <button onClick={() => setScaleX(s => s / 1.2)} style={btnStyle} title="Zoom Out">-</button>
                        </div>
                    </div>
                </div>
            )}

            <div
                ref={scrollContainerRef}
                style={{
                    flex: 1,
                    overflowX: "auto",
                    overflowY: "hidden",
                    position: "relative",
                    background: backgroundColor
                }}
            >
                <canvas ref={canvasRef} style={{ display: "block" }} />

                <div style={{
                    position: "absolute",
                    left: getCursorLeft(),
                    top: 0,
                    bottom: 0,
                    width: "2px",
                    background: "rgba(255, 117, 20, 1)",
                    zIndex: 10,
                    boxShadow: "0 0 5px rgba(255, 117, 20, 0.6)"
                }} />
            </div>
        </div>
    );
}

const btnStyle = {
    background: "#555",
    color: "white",
    border: "1px solid #777",
    borderRadius: "3px",
    width: "24px",
    height: "24px",
    cursor: "pointer",
    fontSize: "14px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: "bold"
};
