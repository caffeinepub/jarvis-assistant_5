import { ScrollArea } from "@/components/ui/scroll-area";
import { Toaster } from "@/components/ui/sonner";
import {
  ChevronRight,
  Mic,
  MicOff,
  Send,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  useClearHistory,
  useGetCommandHistory,
  useProcessCommand,
} from "./hooks/useQueries";

// ── Types ──────────────────────────────────────────────────────────────────
type Status = "ONLINE" | "LISTENING..." | "PROCESSING..." | "SPEAKING...";

interface Message {
  id: string;
  role: "user" | "jarvis";
  text: string;
  timestamp: Date;
}

// ── Speech Recognition type declarations ──────────────────────────────────
interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionInstance extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: Event) => void) | null;
  onend: (() => void) | null;
}

declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition: new () => SpeechRecognitionInstance;
  }
}

// ── HUD Corner Brackets ────────────────────────────────────────────────────
function HudPanel({
  children,
  className = "",
}: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`relative ${className}`}>
      {/* Top-left bracket */}
      <span
        className="hud-bracket absolute top-0 left-0 w-4 h-4 border-t border-l pointer-events-none z-10"
        style={{ borderColor: "oklch(0.78 0.18 195 / 0.6)" }}
      />
      {/* Top-right bracket */}
      <span
        className="hud-bracket absolute top-0 right-0 w-4 h-4 border-t border-r pointer-events-none z-10"
        style={{ borderColor: "oklch(0.78 0.18 195 / 0.6)" }}
      />
      {/* Bottom-left bracket */}
      <span
        className="hud-bracket absolute bottom-0 left-0 w-4 h-4 border-b border-l pointer-events-none z-10"
        style={{ borderColor: "oklch(0.78 0.18 195 / 0.6)" }}
      />
      {/* Bottom-right bracket */}
      <span
        className="hud-bracket absolute bottom-0 right-0 w-4 h-4 border-b border-r pointer-events-none z-10"
        style={{ borderColor: "oklch(0.78 0.18 195 / 0.6)" }}
      />
      {children}
    </div>
  );
}

// ── Animated Orb ───────────────────────────────────────────────────────────
function JarvisOrb({ status }: { status: Status }) {
  const isListening = status === "LISTENING...";
  const isProcessing = status === "PROCESSING...";

  const orbClass = isListening
    ? "orb-listening"
    : isProcessing
      ? "orb-processing"
      : "orb-idle";
  const ring1Class = isListening ? "jarvis-ring-1-fast" : "jarvis-ring-1";
  const ring2Class = isListening ? "jarvis-ring-2-fast" : "jarvis-ring-2";
  const ring3Class = isListening ? "jarvis-ring-3-fast" : "jarvis-ring-3";

  const ringColor = isListening
    ? "oklch(0.65 0.28 25 / 0.7)"
    : "oklch(0.78 0.18 195 / 0.6)";

  return (
    <div
      className="relative flex items-center justify-center"
      style={{ width: 240, height: 240 }}
    >
      {/* Outer glow backdrop */}
      <div
        className={`absolute rounded-full ${orbClass}`}
        style={{
          width: 200,
          height: 200,
          background: isListening
            ? "radial-gradient(circle, oklch(0.15 0.04 25) 0%, oklch(0.08 0.015 240) 70%)"
            : "radial-gradient(circle, oklch(0.15 0.06 210) 0%, oklch(0.08 0.015 240) 70%)",
          transition: "background 0.5s ease",
        }}
      />

      {/* Ring 1 */}
      <div
        className={`absolute rounded-full ${ring1Class}`}
        style={{
          width: 200,
          height: 200,
          border: `1.5px solid ${ringColor}`,
          boxShadow: `0 0 6px 1px ${ringColor}`,
          transformStyle: "preserve-3d",
          transition: "border-color 0.5s ease, box-shadow 0.5s ease",
        }}
      />

      {/* Ring 2 */}
      <div
        className={`absolute rounded-full ${ring2Class}`}
        style={{
          width: 165,
          height: 165,
          border: `1px solid ${ringColor}`,
          boxShadow: `0 0 4px 1px ${ringColor}`,
          transformStyle: "preserve-3d",
          transition: "border-color 0.5s ease, box-shadow 0.5s ease",
        }}
      />

      {/* Ring 3 */}
      <div
        className={`absolute rounded-full ${ring3Class}`}
        style={{
          width: 130,
          height: 130,
          border: `1.5px solid ${ringColor}`,
          boxShadow: `0 0 8px 2px ${ringColor}`,
          transformStyle: "preserve-3d",
          transition: "border-color 0.5s ease, box-shadow 0.5s ease",
        }}
      />

      {/* Core orb image */}
      <div
        className="absolute rounded-full overflow-hidden"
        style={{ width: 100, height: 100 }}
      >
        <img
          src="/assets/generated/jarvis-orb.dim_400x400.png"
          alt="Jarvis Core"
          className="w-full h-full object-cover opacity-90"
        />
      </div>

      {/* Center dot */}
      <div
        className="absolute rounded-full"
        style={{
          width: 12,
          height: 12,
          background: isListening
            ? "radial-gradient(circle, oklch(0.85 0.25 25), oklch(0.65 0.28 25))"
            : "radial-gradient(circle, oklch(0.95 0.1 195), oklch(0.78 0.18 195))",
          boxShadow: isListening
            ? "0 0 12px 4px oklch(0.65 0.28 25)"
            : "0 0 12px 4px oklch(0.78 0.18 195)",
          transition: "all 0.5s ease",
        }}
      />
    </div>
  );
}

// ── Data Readout ───────────────────────────────────────────────────────────
function DataReadout() {
  const [val1, setVal1] = useState(87);
  const [val2, setVal2] = useState(42);
  const [val3, setVal3] = useState(96);

  useEffect(() => {
    const interval = setInterval(() => {
      setVal1(Math.floor(Math.random() * 30) + 70);
      setVal2(Math.floor(Math.random() * 60) + 30);
      setVal3(Math.floor(Math.random() * 10) + 90);
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div
      className="font-mono text-xs space-y-1"
      style={{ color: "oklch(0.5 0.07 210)" }}
    >
      <div className="flex items-center gap-2">
        <span className="data-blink" style={{ color: "oklch(0.78 0.18 195)" }}>
          ▪
        </span>
        <span>SYS:</span>
        <span style={{ color: "oklch(0.78 0.18 195)" }}>{val1}%</span>
      </div>
      <div className="flex items-center gap-2">
        <span
          className="data-blink"
          style={{ color: "oklch(0.65 0.22 220)", animationDelay: "0.5s" }}
        >
          ▪
        </span>
        <span>NET:</span>
        <span style={{ color: "oklch(0.65 0.22 220)" }}>{val2}ms</span>
      </div>
      <div className="flex items-center gap-2">
        <span
          className="data-blink"
          style={{ color: "oklch(0.72 0.18 170)", animationDelay: "1s" }}
        >
          ▪
        </span>
        <span>CPU:</span>
        <span style={{ color: "oklch(0.72 0.18 170)" }}>{val3}%</span>
      </div>
    </div>
  );
}

// ── Message Bubble ─────────────────────────────────────────────────────────
function MessageBubble({ msg }: { msg: Message }) {
  const isUser = msg.role === "user";

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={`flex ${isUser ? "justify-end" : "justify-start"} mb-3`}
    >
      <div
        className={`max-w-[80%] ${isUser ? "items-end" : "items-start"} flex flex-col gap-1`}
      >
        <div
          className="px-3 py-2 text-sm font-mono relative"
          style={{
            background: isUser
              ? "oklch(0.15 0.06 195 / 0.8)"
              : "oklch(0.12 0.04 230 / 0.9)",
            border: `1px solid ${isUser ? "oklch(0.78 0.18 195 / 0.5)" : "oklch(0.65 0.22 220 / 0.4)"}`,
            color: isUser ? "oklch(0.88 0.1 195)" : "oklch(0.85 0.07 220)",
            borderRadius: isUser ? "4px 4px 0 4px" : "4px 4px 4px 0",
            boxShadow: isUser
              ? "0 0 8px oklch(0.78 0.18 195 / 0.15)"
              : "0 0 8px oklch(0.65 0.22 220 / 0.15)",
          }}
        >
          {!isUser && (
            <span
              className="text-xs font-semibold mb-1 block"
              style={{ color: "oklch(0.65 0.22 220)" }}
            >
              ◆ JARVIS
            </span>
          )}
          {isUser && (
            <span
              className="text-xs font-semibold mb-1 block text-right"
              style={{ color: "oklch(0.78 0.18 195)" }}
            >
              YOU ◆
            </span>
          )}
          <p className="leading-relaxed whitespace-pre-wrap break-words">
            {msg.text}
          </p>
        </div>
        <span
          className="text-xs px-1"
          style={{ color: "oklch(0.35 0.05 220)" }}
        >
          {msg.timestamp.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </span>
      </div>
    </motion.div>
  );
}

// ── Main App ───────────────────────────────────────────────────────────────
export default function App() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "jarvis",
      text: "Good day. I am J.A.R.V.I.S — Just A Rather Very Intelligent System. How may I assist you?",
      timestamp: new Date(),
    },
  ]);
  const [status, setStatus] = useState<Status>("ONLINE");
  const [inputText, setInputText] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const { data: historyData } = useGetCommandHistory();
  const { mutateAsync: processCommand } = useProcessCommand();
  const { mutateAsync: clearHistory } = useClearHistory();

  // Load history on mount
  useEffect(() => {
    if (historyData && historyData.length > 0) {
      const historyMessages: Message[] = historyData.flatMap(
        ([cmd, resp], i) => [
          {
            id: `hist-user-${i}`,
            role: "user" as const,
            text: cmd,
            timestamp: new Date(Date.now() - (historyData.length - i) * 60000),
          },
          {
            id: `hist-jarvis-${i}`,
            role: "jarvis" as const,
            text: resp,
            timestamp: new Date(
              Date.now() - (historyData.length - i) * 60000 + 1000,
            ),
          },
        ],
      );
      setMessages([
        {
          id: "welcome",
          role: "jarvis",
          text: "Good day. I am J.A.R.V.I.S — Just A Rather Very Intelligent System. How may I assist you?",
          timestamp: new Date(),
        },
        ...historyMessages,
      ]);
    }
  }, [historyData]);

  // Auto-scroll to bottom
  // biome-ignore lint/correctness/useExhaustiveDependencies: messages triggers scroll
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Setup speech recognition
  useEffect(() => {
    const SpeechRec =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setSpeechSupported(false);
      return;
    }

    const recognition = new SpeechRec();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = "en-US";

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const transcript = event.results[0]?.[0]?.transcript ?? "";
      if (transcript) {
        handleSendMessage(transcript);
      }
    };

    recognition.onerror = () => {
      setIsListening(false);
      setStatus("ONLINE");
      toast.error("Speech recognition error. Please try again.");
    };

    recognition.onend = () => {
      setIsListening(false);
      setStatus("ONLINE");
    };

    recognitionRef.current = recognition;
  }, []);

  const speak = useCallback(
    (text: string) => {
      if (isMuted || !window.speechSynthesis) return;

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.95;
      utterance.pitch = 0.85;
      utterance.volume = 0.9;

      // Try to find a British or robotic-sounding voice
      const voices = window.speechSynthesis.getVoices();
      const preferred = voices.find(
        (v) =>
          v.name.toLowerCase().includes("british") ||
          v.name.toLowerCase().includes("en-gb") ||
          v.lang === "en-GB",
      );
      if (preferred) utterance.voice = preferred;

      utterance.onstart = () => setStatus("SPEAKING...");
      utterance.onend = () => setStatus("ONLINE");

      utteranceRef.current = utterance;
      window.speechSynthesis.speak(utterance);
    },
    [isMuted],
  );

  const handleSendMessage = useCallback(
    async (text: string) => {
      if (!text.trim()) return;

      const userMsg: Message = {
        id: `user-${Date.now()}`,
        role: "user",
        text: text.trim(),
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, userMsg]);
      setInputText("");
      setStatus("PROCESSING...");

      try {
        const response = await processCommand(text.trim());
        const jarvisMsg: Message = {
          id: `jarvis-${Date.now()}`,
          role: "jarvis",
          text: response,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, jarvisMsg]);
        setStatus("ONLINE");
        speak(response);
      } catch (err) {
        console.error(err);
        const errorMsg: Message = {
          id: `error-${Date.now()}`,
          role: "jarvis",
          text: "I encountered an error processing your request. Please try again.",
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, errorMsg]);
        setStatus("ONLINE");
        toast.error("Command processing failed");
      }
    },
    [processCommand, speak],
  );

  const handleSubmit = useCallback(
    (e?: React.FormEvent) => {
      e?.preventDefault();
      if (inputText.trim()) {
        handleSendMessage(inputText);
      }
    },
    [inputText, handleSendMessage],
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSubmit();
      }
    },
    [handleSubmit],
  );

  const toggleListening = useCallback(() => {
    if (!speechSupported) {
      toast.error("Speech recognition is not supported in your browser.");
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      setStatus("ONLINE");
    } else {
      try {
        window.speechSynthesis?.cancel();
        recognitionRef.current?.start();
        setIsListening(true);
        setStatus("LISTENING...");
      } catch {
        toast.error("Could not start speech recognition.");
        setIsListening(false);
        setStatus("ONLINE");
      }
    }
  }, [isListening, speechSupported]);

  const handleClearHistory = useCallback(async () => {
    try {
      await clearHistory();
      setMessages([
        {
          id: "welcome-new",
          role: "jarvis",
          text: "History cleared. Ready for new commands.",
          timestamp: new Date(),
        },
      ]);
      toast.success("History cleared");
    } catch {
      toast.error("Failed to clear history");
    }
  }, [clearHistory]);

  const statusColor = {
    ONLINE: "oklch(0.78 0.18 195)",
    "LISTENING...": "oklch(0.65 0.28 25)",
    "PROCESSING...": "oklch(0.72 0.18 170)",
    "SPEAKING...": "oklch(0.65 0.22 220)",
  }[status];

  return (
    <div
      className="min-h-screen flex flex-col relative overflow-hidden"
      style={{
        background: "oklch(0.06 0.015 240)",
        fontFamily: "'Geist Mono', 'JetBrains Mono', monospace",
      }}
    >
      {/* Background grid */}
      <div
        className="absolute inset-0 pointer-events-none grid-bg"
        style={{
          backgroundImage: `
            linear-gradient(oklch(0.78 0.18 195 / 0.04) 1px, transparent 1px),
            linear-gradient(90deg, oklch(0.78 0.18 195 / 0.04) 1px, transparent 1px)
          `,
          backgroundSize: "40px 40px",
        }}
      />

      {/* Scan line */}
      <div
        className="absolute inset-x-0 h-px pointer-events-none scan-line"
        style={{
          background:
            "linear-gradient(90deg, transparent, oklch(0.78 0.18 195 / 0.4), transparent)",
        }}
      />

      {/* Radial glow at center */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 60% 50% at 50% 40%, oklch(0.15 0.06 210 / 0.3) 0%, transparent 70%)",
        }}
      />

      {/* ── Header ── */}
      <header
        className="relative z-10 flex items-center justify-between px-4 md:px-8 py-3 md:py-4"
        style={{ borderBottom: "1px solid oklch(0.25 0.06 220 / 0.5)" }}
      >
        <div>
          <h1
            className="text-lg md:text-2xl font-mono font-bold tracking-[0.3em]"
            style={{
              color: "oklch(0.88 0.1 195)",
              textShadow: "0 0 20px oklch(0.78 0.18 195 / 0.5)",
            }}
          >
            J.A.R.V.I.S
          </h1>
          <p
            className="text-xs tracking-widest hidden sm:block"
            style={{ color: "oklch(0.45 0.07 210)" }}
          >
            JUST A RATHER VERY INTELLIGENT SYSTEM
          </p>
        </div>

        <div className="flex items-center gap-3 md:gap-6">
          <DataReadout />
          {/* Mute toggle */}
          <button
            type="button"
            onClick={() => setIsMuted((m) => !m)}
            className="p-2 rounded transition-all duration-200"
            style={{
              color: isMuted ? "oklch(0.45 0.07 210)" : "oklch(0.78 0.18 195)",
              border: "1px solid oklch(0.25 0.06 220 / 0.6)",
              background: "oklch(0.1 0.02 230)",
            }}
            title={isMuted ? "Unmute" : "Mute"}
            aria-label={isMuted ? "Unmute speech" : "Mute speech"}
          >
            {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
        </div>
      </header>

      {/* ── Main Content ── */}
      <main className="relative z-10 flex-1 flex flex-col lg:flex-row gap-0 overflow-hidden">
        {/* Left: Orb + Status */}
        <div
          className="flex flex-col items-center justify-center py-6 lg:py-0 px-4
          lg:w-[420px] lg:min-w-[420px] lg:border-r"
          style={{ borderColor: "oklch(0.25 0.06 220 / 0.4)" }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="flex flex-col items-center gap-4"
          >
            {/* Orb */}
            <JarvisOrb status={status} />

            {/* Status */}
            <div className="flex items-center gap-2 mt-2">
              <span
                className="inline-block w-2 h-2 rounded-full"
                style={{
                  background: statusColor,
                  boxShadow: `0 0 8px 2px ${statusColor}`,
                  transition: "all 0.5s ease",
                }}
              />
              <span
                className="font-mono text-sm tracking-[0.2em] status-text-glow"
                style={{ color: statusColor, transition: "color 0.5s ease" }}
              >
                {status}
              </span>
            </div>

            {/* Microphone button */}
            <HudPanel className="mt-2">
              <motion.button
                onClick={toggleListening}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="flex items-center gap-2 px-5 py-3 font-mono text-sm tracking-widest transition-all duration-300"
                style={{
                  background: isListening
                    ? "oklch(0.12 0.04 25 / 0.8)"
                    : "oklch(0.1 0.03 220 / 0.8)",
                  border: `1px solid ${isListening ? "oklch(0.65 0.28 25 / 0.8)" : "oklch(0.78 0.18 195 / 0.5)"}`,
                  color: isListening
                    ? "oklch(0.78 0.22 25)"
                    : "oklch(0.78 0.18 195)",
                  boxShadow: isListening
                    ? "0 0 16px 4px oklch(0.65 0.28 25 / 0.3)"
                    : "0 0 8px 2px oklch(0.78 0.18 195 / 0.15)",
                  transition: "all 0.3s ease",
                }}
                aria-label={
                  isListening ? "Stop listening" : "Start voice command"
                }
                disabled={!speechSupported}
              >
                {isListening ? <MicOff size={18} /> : <Mic size={18} />}
                <span>{isListening ? "STOP" : "SPEAK"}</span>
              </motion.button>
            </HudPanel>

            {!speechSupported && (
              <p
                className="text-xs text-center mt-1 max-w-[240px]"
                style={{ color: "oklch(0.5 0.07 210)" }}
              >
                Speech recognition unavailable in this browser. Use text input
                below.
              </p>
            )}

            {/* System stats strip */}
            <div className="hidden lg:flex flex-col gap-2 mt-4 w-full px-4">
              {[
                {
                  label: "NEURAL CORE",
                  value: "ACTIVE",
                  color: "oklch(0.72 0.18 170)",
                },
                {
                  label: "VOICE MODULE",
                  value: speechSupported ? "READY" : "OFFLINE",
                  color: speechSupported
                    ? "oklch(0.78 0.18 195)"
                    : "oklch(0.45 0.07 210)",
                },
                {
                  label: "UPLINK",
                  value: "SECURE",
                  color: "oklch(0.65 0.22 220)",
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between text-xs font-mono"
                  style={{ color: "oklch(0.4 0.06 215)" }}
                >
                  <span className="flex items-center gap-1">
                    <ChevronRight size={10} style={{ color: item.color }} />
                    {item.label}
                  </span>
                  <span style={{ color: item.color }}>{item.value}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Right: Conversation + Input */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Conversation panel header */}
          <div
            className="flex items-center justify-between px-4 py-2"
            style={{ borderBottom: "1px solid oklch(0.25 0.06 220 / 0.3)" }}
          >
            <span
              className="font-mono text-xs tracking-widest"
              style={{ color: "oklch(0.5 0.07 210)" }}
            >
              ◈ COMMAND LOG
            </span>
            <button
              type="button"
              onClick={handleClearHistory}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono tracking-wider transition-all duration-200"
              style={{
                color: "oklch(0.55 0.1 25)",
                border: "1px solid oklch(0.35 0.1 25 / 0.4)",
                background: "oklch(0.1 0.02 25 / 0.3)",
              }}
              aria-label="Clear history"
            >
              <Trash2 size={12} />
              <span>CLEAR</span>
            </button>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto px-4 py-4"
            style={{ minHeight: 0 }}
          >
            <AnimatePresence mode="popLayout">
              {messages.map((msg) => (
                <MessageBubble key={msg.id} msg={msg} />
              ))}
            </AnimatePresence>

            {status === "PROCESSING..." && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex items-center gap-2 ml-2 mb-3"
              >
                <span
                  className="text-xs font-semibold"
                  style={{ color: "oklch(0.65 0.22 220)" }}
                >
                  ◆ JARVIS
                </span>
                <div className="flex gap-1">
                  {[0, 0.3, 0.6].map((delay) => (
                    <span
                      key={delay}
                      className="w-1.5 h-1.5 rounded-full"
                      style={{
                        background: "oklch(0.65 0.22 220)",
                        animation: `data-blink 1s ease-in-out ${delay}s infinite`,
                      }}
                    />
                  ))}
                </div>
              </motion.div>
            )}
          </div>

          {/* Input bar */}
          <div
            className="px-4 py-3"
            style={{ borderTop: "1px solid oklch(0.25 0.06 220 / 0.3)" }}
          >
            <HudPanel>
              <form
                onSubmit={handleSubmit}
                className="flex items-center gap-2 px-3 py-2"
                style={{
                  background: "oklch(0.1 0.02 230 / 0.8)",
                  border: "1px solid oklch(0.3 0.08 215 / 0.5)",
                }}
              >
                <ChevronRight
                  size={16}
                  style={{ color: "oklch(0.78 0.18 195 / 0.7)", flexShrink: 0 }}
                />
                <input
                  ref={inputRef}
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Enter command..."
                  className="flex-1 bg-transparent outline-none font-mono text-sm placeholder:opacity-40 min-w-0"
                  style={{
                    color: "oklch(0.88 0.08 200)",
                    caretColor: "oklch(0.78 0.18 195)",
                  }}
                  aria-label="Command input"
                  autoComplete="off"
                  spellCheck={false}
                />
                <motion.button
                  type="submit"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  disabled={!inputText.trim() || status === "PROCESSING..."}
                  className="flex items-center gap-1.5 px-3 py-1.5 font-mono text-xs tracking-wider transition-all duration-200 disabled:opacity-40"
                  style={{
                    background: "oklch(0.78 0.18 195 / 0.15)",
                    border: "1px solid oklch(0.78 0.18 195 / 0.5)",
                    color: "oklch(0.78 0.18 195)",
                  }}
                  aria-label="Send command"
                >
                  <Send size={14} />
                  <span className="hidden sm:inline">SEND</span>
                </motion.button>
              </form>
            </HudPanel>
          </div>
        </div>
      </main>

      {/* ── Footer ── */}
      <footer
        className="relative z-10 py-2 px-4 text-center"
        style={{ borderTop: "1px solid oklch(0.25 0.06 220 / 0.3)" }}
      >
        <p
          className="font-mono text-xs"
          style={{ color: "oklch(0.35 0.05 220)" }}
        >
          © {new Date().getFullYear()}. Built with{" "}
          <span style={{ color: "oklch(0.65 0.28 25)" }}>♥</span> using{" "}
          <a
            href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:underline"
            style={{ color: "oklch(0.78 0.18 195)" }}
          >
            caffeine.ai
          </a>
        </p>
      </footer>

      <Toaster
        theme="dark"
        toastOptions={{
          style: {
            background: "oklch(0.12 0.03 230)",
            border: "1px solid oklch(0.3 0.08 215 / 0.5)",
            color: "oklch(0.88 0.08 200)",
            fontFamily: "Geist Mono, monospace",
          },
        }}
      />
    </div>
  );
}
