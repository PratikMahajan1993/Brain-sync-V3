import { useState } from "react";
import { Send, Paperclip, Bot, User } from "lucide-react";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
import { ScrollArea } from "./ui/scroll-area";
import { motion } from "motion/react";
import { Avatar } from "./ui/avatar";

interface Message {
  id: string;
  sender: "user" | "agent";
  content: string;
  timestamp: string;
  agentName?: string;
}

interface ChatAreaProps {
  agentName: string;
  agentColor: string;
  messages: Message[];
  onSendMessage: (message: string) => void;
}

export function ChatArea({
  agentName,
  agentColor,
  messages,
  onSendMessage,
}: ChatAreaProps) {
  const [input, setInput] = useState("");

  const handleSend = () => {
    if (input.trim()) {
      onSendMessage(input);
      setInput("");
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex-1 flex flex-col h-screen">
      {/* Chat Header */}
      <div className="border-b border-border/50 bg-gradient-to-r from-background via-background to-background/95 backdrop-blur-xl p-4">
        <div className="flex items-center gap-3">
          <div
            className={`p-2 rounded-xl bg-gradient-to-br ${agentColor} border border-opacity-30`}
          >
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg">{agentName}</h2>
            <p className="text-xs text-muted-foreground">Active Session</p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 p-6">
        <div className="space-y-6 max-w-4xl mx-auto">
          {messages.map((message, index) => (
            <motion.div
              key={message.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className={`flex gap-4 ${
                message.sender === "user" ? "justify-end" : "justify-start"
              }`}
            >
              {message.sender === "agent" && (
                <Avatar className="w-10 h-10 border border-border/50">
                  <div
                    className={`w-full h-full flex items-center justify-center bg-gradient-to-br ${agentColor}`}
                  >
                    <Bot className="w-5 h-5" />
                  </div>
                </Avatar>
              )}

              <div
                className={`max-w-2xl ${
                  message.sender === "user" ? "text-right" : "text-left"
                }`}
              >
                <div
                  className={`inline-block p-4 rounded-2xl ${
                    message.sender === "user"
                      ? "bg-gradient-to-br from-cyan-500/20 to-blue-500/20 border border-cyan-500/30"
                      : "bg-muted/50 border border-border/50"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{message.content}</p>
                </div>
                <p className="text-xs text-muted-foreground mt-2 px-2">
                  {message.timestamp}
                </p>
              </div>

              {message.sender === "user" && (
                <Avatar className="w-10 h-10 border border-border/50">
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-cyan-500/30 to-blue-500/30">
                    <User className="w-5 h-5" />
                  </div>
                </Avatar>
              )}
            </motion.div>
          ))}
        </div>
      </ScrollArea>

      {/* Input Area */}
      <div className="border-t border-border/50 p-4 bg-gradient-to-t from-background via-background to-background/95 backdrop-blur-xl">
        <div className="max-w-4xl mx-auto">
          <div className="relative">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyPress}
              placeholder={`Brainstorm with ${agentName}...`}
              className="pr-24 min-h-[60px] resize-none bg-muted/50 border-border/50 focus:border-cyan-500/50 focus:ring-cyan-500/20"
            />
            <div className="absolute right-2 bottom-2 flex gap-2">
              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 hover:bg-muted"
              >
                <Paperclip className="w-4 h-4" />
              </Button>
              <Button
                onClick={handleSend}
                size="icon"
                className="h-9 w-9 bg-gradient-to-br from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 text-white"
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
