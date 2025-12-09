import React, { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Mic, Square, Trash2, ChevronDown } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { chatWithGemini } from '../services/geminiService';
import { Content } from '@google/genai';

interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  audioData?: { mimeType: string, data: string };
}

const CHAT_STORAGE_KEY = 'halalguard_chat_history';

const ChatBot: React.FC = () => {
  const { t, language } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  
  // Audio Recording State
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  // Load history on mount
  useEffect(() => {
    const saved = localStorage.getItem(CHAT_STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setMessages(parsed);
      } catch (e) {
        console.error("Failed to load chat history", e);
      }
    } else {
      setMessages([{
        id: 'welcome',
        role: 'model',
        text: t('chatWelcome')
      }]);
    }
  }, [t]);

  // Save history on change
  useEffect(() => {
    if (messages.length > 0) {
      const cleanHistory = messages.map(m => {
        const { audioData, ...rest } = m;
        return rest;
      });
      localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(cleanHistory));
    }
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  const clearChat = () => {
    if (window.confirm("Clear chat history?")) {
      const welcomeMsg: Message = {
        id: 'welcome',
        role: 'model',
        text: t('chatWelcome')
      };
      setMessages([welcomeMsg]);
      localStorage.removeItem(CHAT_STORAGE_KEY);
    }
  };

  const handleCancel = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsLoading(false);
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      chunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorderRef.current.onstop = async () => {
        const mimeType = 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: mimeType });
        
        const reader = new FileReader();
        reader.readAsDataURL(blob);
        reader.onloadend = async () => {
          const base64String = (reader.result as string).split(',')[1];
          if (base64String) {
            await handleSendAudio(base64String, mimeType);
          }
        };
        
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Mic error", err);
      alert("Could not access microphone. Please ensure permissions are granted.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleSendAudio = async (base64Data: string, mimeType: string) => {
    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: "🎤 Voice Message",
      audioData: { mimeType, data: base64Data }
    };

    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);
    
    // Setup cancellation
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const history = getHistoryForGemini();
      const responseText = await chatWithGemini(
        { mimeType, data: base64Data },
        language,
        history
      );

      if (controller.signal.aborted) return;

      if (responseText) {
        const botMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'model',
          text: responseText
        };
        setMessages(prev => [...prev, botMessage]);
      }
    } catch (error) {
      if (controller.signal.aborted) return;
      console.error("Chat error:", error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: "Sorry, I couldn't process the audio. Please try again."
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false);
        abortControllerRef.current = null;
      }
    }
  };

  const handleSendText = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: input
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    // Setup cancellation
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const history = getHistoryForGemini();
      const responseText = await chatWithGemini(userMessage.text, language, history);

      if (controller.signal.aborted) return;

      if (responseText) {
        const botMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'model',
          text: responseText
        };
        setMessages(prev => [...prev, botMessage]);
      }
    } catch (error) {
      if (controller.signal.aborted) return;
      console.error("Chat error:", error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: "Sorry, I encountered an error. Please try again."
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      if (!controller.signal.aborted) {
         setIsLoading(false);
         abortControllerRef.current = null;
      }
    }
  };

  const getHistoryForGemini = (): Content[] => {
    return messages
      .filter(m => m.id !== 'welcome')
      .map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      }));
  };

  return (
    <>
      {/* Chat Window */}
      <div 
        className={`fixed z-40 bg-white shadow-2xl transition-all duration-300 overflow-hidden flex flex-col border border-slate-200
          ${isOpen 
            ? 'opacity-100 translate-y-0 pointer-events-auto' 
            : 'opacity-0 translate-y-10 pointer-events-none'}
          /* Desktop: Above launcher */
          md:bottom-24 md:right-6 md:w-96 md:h-[600px] md:rounded-2xl
          /* Mobile: Full screen */
          bottom-0 right-0 w-full h-full
        `}
      >
        {/* Header */}
        <div className="bg-emerald-600 p-4 flex items-center justify-between text-white">
          <div className="flex items-center gap-2">
            <MessageCircle className="w-5 h-5" />
            <h3 className="font-bold">{t('chatTitle')}</h3>
          </div>
          <div className="flex items-center gap-1">
            <button 
              onClick={clearChat}
              className="p-1 hover:bg-emerald-500 rounded transition-colors"
              title="Clear Chat History"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button 
              onClick={() => setIsOpen(false)}
              className="p-1 hover:bg-emerald-500 rounded transition-colors md:hidden"
            >
              <ChevronDown className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-emerald-600 text-white rounded-tr-none'
                    : 'bg-white text-slate-800 shadow-sm border border-slate-100 rounded-tl-none'
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start items-center gap-2">
               <div className="bg-white px-4 py-3 rounded-2xl rounded-tl-none shadow-sm border border-slate-100 flex items-center gap-1.5">
                 <div className="w-2 h-2 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                 <div className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                 <div className="w-2 h-2 bg-emerald-600 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
               </div>
               <button 
                 onClick={handleCancel}
                 className="p-2 bg-slate-100 hover:bg-rose-100 hover:text-rose-600 rounded-full transition-colors text-slate-400"
                 title="Stop generating"
               >
                 <Square className="w-4 h-4 fill-current" />
               </button>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="p-4 bg-white border-t border-slate-200">
          {/* Add padding right on mobile to avoid overlap with launcher button */}
          <div className="flex gap-2 items-end md:pr-0 pr-16">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendText();
                }
              }}
              placeholder={t('chatPlaceholder')}
              className="flex-1 resize-none h-12 py-3 px-4 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none text-sm bg-slate-50"
            />
            
            {/* Mic Button */}
            <button
               onClick={isRecording ? stopRecording : startRecording}
               disabled={isLoading || (!!input.trim() && !isRecording)}
               className={`h-12 w-12 rounded-xl flex items-center justify-center transition-all shadow-md shrink-0 ${
                 isRecording 
                   ? 'bg-rose-500 text-white hover:bg-rose-600 animate-pulse' 
                   : 'bg-slate-100 text-slate-600 hover:bg-emerald-100 hover:text-emerald-600'
               }`}
               title={isRecording ? "Stop Recording" : "Voice Message"}
            >
              {isRecording ? <Square className="w-5 h-5 fill-current" /> : <Mic className="w-5 h-5" />}
            </button>

            {/* Send or Stop Button */}
            {isLoading ? (
              <button
                onClick={handleCancel}
                className="h-12 w-12 bg-rose-500 text-white rounded-xl flex items-center justify-center hover:bg-rose-600 transition-colors shadow-md shrink-0"
                title="Stop Generating"
              >
                <Square className="w-5 h-5 fill-current" />
              </button>
            ) : input.trim() ? (
              <button
                onClick={handleSendText}
                className="h-12 w-12 bg-emerald-600 text-white rounded-xl flex items-center justify-center hover:bg-emerald-700 transition-colors shadow-md shrink-0"
              >
                <Send className="w-5 h-5" />
              </button>
            ) : null}
          </div>
          {isRecording && (
             <p className="text-xs text-rose-500 text-center mt-2 font-medium">Recording...</p>
          )}
        </div>
      </div>

      {/* Launcher Button - Permanent Close/Open Toggle */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`fixed bottom-6 right-6 p-4 rounded-full shadow-2xl transition-all z-50 flex items-center justify-center group
          ${isOpen ? 'bg-slate-800 text-white rotate-90' : 'bg-emerald-600 text-white hover:bg-emerald-700 hover:scale-110'}
        `}
        title={isOpen ? "Close Chat" : t('chatTitle')}
      >
        {isOpen ? <X className="w-6 h-6" /> : <MessageCircle className="w-6 h-6" />}
        {!isOpen && (
          <span className="absolute right-full mr-3 bg-slate-900 text-white px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none hidden md:block">
            {t('chatTitle')}
          </span>
        )}
      </button>
    </>
  );
};

export default ChatBot;