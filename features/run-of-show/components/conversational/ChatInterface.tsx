/**
 * ChatInterface - Natural Conversation UI Component
 * 
 * This component provides a chat-like interface for the conversational
 * workflow builder. It handles message display, user input, and typing
 * indicators to create a natural conversation experience.
 * 
 * Features:
 * - Chat message display with role differentiation
 * - Real-time typing indicators
 * - Message timestamps and formatting
 * - Auto-scroll to latest messages
 * - Input validation and submission
 * 
 * Created: January 2025
 * Last Updated: January 2025
 */

'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Send, 
  Bot, 
  User, 
  Loader2,
  MessageSquare,
  Clock,
  Sparkles
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { ConversationMessage } from '../../types';

// =============================================================================
// INTERFACES
// =============================================================================

interface ChatInterfaceProps {
  /** Array of conversation messages */
  messages: ConversationMessage[];
  
  /** Callback when user sends a message */
  onSendMessage: (message: string) => Promise<void> | void;
  
  /** Whether AI is currently processing */
  isProcessing: boolean;
  
  /** Current conversation stage for context */
  currentStage: 'DISCOVERY' | 'STEPS' | 'DETAILS' | 'VALIDATION' | 'COMPLETE';
  
  /** Placeholder text for input */
  placeholder?: string;
  
  /** Disabled state */
  disabled?: boolean;
}

interface MessageBubbleProps {
  message: ConversationMessage;
  isLatest: boolean;
}

// =============================================================================
// MESSAGE BUBBLE COMPONENT
// =============================================================================

function MessageBubble({ message, isLatest }: MessageBubbleProps) {
  const isUser = message.role === 'USER';
  const isSystem = message.role === 'SYSTEM';
  
  const formatTimestamp = (timestamp: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    }).format(timestamp);
  };
  
  return (
    <div
      className={cn(
        "flex w-full mb-4",
        isUser ? "justify-end" : "justify-start"
      )}
    >
      <div
        className={cn(
          "flex max-w-[80%] gap-3",
          isUser ? "flex-row-reverse" : "flex-row"
        )}
      >
        {/* Avatar */}
        <div
          className={cn(
            "w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-1",
            isUser 
              ? "bg-blue-600" 
              : isSystem 
                ? "bg-gray-500"
                : "bg-purple-600"
          )}
        >
          {isUser ? (
            <User className="w-4 h-4 text-white" />
          ) : isSystem ? (
            <MessageSquare className="w-4 h-4 text-white" />
          ) : (
            <Bot className="w-4 h-4 text-white" />
          )}
        </div>
        
        {/* Message Content */}
        <div
          className={cn(
            "rounded-lg px-4 py-3 space-y-1",
            isUser 
              ? "bg-blue-600 text-white" 
              : isSystem
                ? "bg-gray-100 text-gray-800 border border-gray-200"
                : "bg-white text-gray-900 border border-gray-200 shadow-sm"
          )}
        >
          {/* Message Text */}
          <div className="text-sm leading-relaxed whitespace-pre-wrap">
            {message.content}
          </div>
          
          {/* Extracted Data Preview (for assistant messages) */}
          {!isUser && message.extractedData && (
            <div className="mt-2 pt-2 border-t border-gray-200 text-xs text-gray-600">
              <div className="flex items-center gap-1 mb-1">
                <Sparkles className="w-3 h-3" />
                <span className="font-medium">Extracted Information:</span>
              </div>
              <div className="bg-gray-50 rounded p-2 text-gray-700">
                {Object.entries(message.extractedData).map(([key, value]) => (
                  <div key={key} className="flex gap-2">
                    <span className="font-medium">{key}:</span>
                    <span>{typeof value === 'string' ? value : JSON.stringify(value)}</span>
                  </div>
                )).slice(0, 3)}
              </div>
            </div>
          )}
          
          {/* Timestamp */}
          <div
            className={cn(
              "text-xs flex items-center gap-1",
              isUser ? "text-blue-100" : "text-gray-500"
            )}
          >
            <Clock className="w-3 h-3" />
            {formatTimestamp(message.timestamp)}
          </div>
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// TYPING INDICATOR COMPONENT
// =============================================================================

function TypingIndicator() {
  return (
    <div className="flex items-center gap-3 mb-4">
      <div className="w-8 h-8 rounded-full bg-purple-600 flex items-center justify-center">
        <Bot className="w-4 h-4 text-white" />
      </div>
      
      <div className="bg-white border border-gray-200 shadow-sm rounded-lg px-4 py-3">
        <div className="flex items-center gap-2 text-gray-600">
          <div className="flex gap-1">
            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
          </div>
          <span className="text-sm">AI is thinking...</span>
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// STAGE INDICATOR COMPONENT
// =============================================================================

function StageIndicator({ stage }: { stage: string }) {
  const stageLabels = {
    'DISCOVERY': 'Process Discovery',
    'STEPS': 'Workflow Steps',
    'DETAILS': 'Detail Enhancement',
    'VALIDATION': 'Validation & Review',
    'COMPLETE': 'Complete'
  };
  
  const stageColors = {
    'DISCOVERY': 'bg-blue-100 text-blue-800',
    'STEPS': 'bg-purple-100 text-purple-800', 
    'DETAILS': 'bg-orange-100 text-orange-800',
    'VALIDATION': 'bg-green-100 text-green-800',
    'COMPLETE': 'bg-gray-100 text-gray-800'
  };
  
  return (
    <div className="text-center py-2 border-b border-gray-100">
      <div className={cn("inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium", stageColors[stage as keyof typeof stageColors])}>
        <div className="w-2 h-2 bg-current rounded-full"></div>
        {stageLabels[stage as keyof typeof stageLabels]}
      </div>
    </div>
  );
}

// =============================================================================
// MAIN COMPONENT
// =============================================================================

export function ChatInterface({
  messages,
  onSendMessage,
  isProcessing,
  currentStage,
  placeholder = "Type your response here...",
  disabled = false
}: ChatInterfaceProps) {
  const [inputValue, setInputValue] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // =============================================================================
  // SCROLL MANAGEMENT
  // =============================================================================
  
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);
  
  useEffect(() => {
    scrollToBottom();
  }, [messages, isProcessing, scrollToBottom]);
  
  // =============================================================================
  // MESSAGE SUBMISSION
  // =============================================================================
  
  const handleSubmit = useCallback(async (e?: React.FormEvent) => {
    e?.preventDefault();
    
    if (!inputValue.trim() || isSubmitting || isProcessing || disabled) {
      return;
    }
    
    setIsSubmitting(true);
    const messageToSend = inputValue.trim();
    setInputValue('');
    
    try {
      await onSendMessage(messageToSend);
    } catch (error) {
      console.error('Error sending message:', error);
      // Restore input value on error
      setInputValue(messageToSend);
    } finally {
      setIsSubmitting(false);
    }
  }, [inputValue, isSubmitting, isProcessing, disabled, onSendMessage]);
  
  // =============================================================================
  // KEYBOARD HANDLING
  // =============================================================================
  
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  }, [handleSubmit]);
  
  // =============================================================================
  // INPUT FOCUS MANAGEMENT
  // =============================================================================
  
  useEffect(() => {
    if (!isProcessing && !isSubmitting && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [isProcessing, isSubmitting]);
  
  // =============================================================================
  // RENDER
  // =============================================================================
  
  const hasMessages = messages.length > 0;
  const isInputDisabled = isProcessing || isSubmitting || disabled;
  
  return (
    <div className="flex flex-col h-full">
      {/* Stage Indicator */}
      <StageIndicator stage={currentStage} />
      
      {/* Messages Area */}
      <ScrollArea className="flex-1 px-4 py-4" ref={scrollAreaRef}>
        <div className="space-y-0">
          {/* Welcome State */}
          {!hasMessages && (
            <div className="text-center py-8 text-gray-500">
              <MessageSquare className="w-12 h-12 mx-auto mb-4 text-gray-400" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Let's Build Your Run of Show
              </h3>
              <p className="text-sm">
                I'll ask you questions to understand your process and build comprehensive documentation.
              </p>
            </div>
          )}
          
          {/* Messages */}
          {messages.map((message, index) => (
            <MessageBubble
              key={index}
              message={message}
              isLatest={index === messages.length - 1}
            />
          ))}
          
          {/* Typing Indicator */}
          {isProcessing && <TypingIndicator />}
          
          {/* Scroll Anchor */}
          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>
      
      {/* Input Area */}
      <div className="border-t border-gray-200 p-4 bg-white">
        <form onSubmit={handleSubmit} className="flex gap-3">
          <div className="flex-1">
            <Textarea
              ref={textareaRef}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={isInputDisabled ? "Processing your response..." : placeholder}
              disabled={isInputDisabled}
              rows={1}
              className="min-h-[44px] resize-none"
            />
          </div>
          
          <Button
            type="submit"
            disabled={isInputDisabled || !inputValue.trim()}
            className="px-4"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </form>
        
        {/* Input Hints */}
        <div className="mt-2 text-xs text-gray-500 flex items-center justify-between">
          <span>Press Enter to send, Shift+Enter for new line</span>
          {currentStage === 'DISCOVERY' && (
            <span>💡 Start by describing what process you want to document</span>
          )}
        </div>
      </div>
    </div>
  );
}