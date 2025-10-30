import { motion } from "motion/react";
import { Sparkles, FileText, AlertCircle, TrendingUp } from "lucide-react";
import { Button } from "./ui/button";
import { ScrollArea } from "./ui/scroll-area";
import { Badge } from "./ui/badge";

interface Suggestion {
  id: string;
  type: "create" | "update" | "insight";
  title: string;
  description: string;
  priority: "high" | "medium" | "low";
  timestamp: string;
}

interface SynapseMonitorProps {
  suggestions: Suggestion[];
  onApplySuggestion: (id: string) => void;
  onDismissSuggestion: (id: string) => void;
}

export function SynapseMonitor({
  suggestions,
  onApplySuggestion,
  onDismissSuggestion,
}: SynapseMonitorProps) {
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return "bg-red-500/20 text-red-400 border-red-500/30";
      case "medium":
        return "bg-yellow-500/20 text-yellow-400 border-yellow-500/30";
      case "low":
        return "bg-green-500/20 text-green-400 border-green-500/30";
      default:
        return "bg-muted/20 text-muted-foreground border-border/30";
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case "create":
        return <FileText className="w-4 h-4" />;
      case "update":
        return <TrendingUp className="w-4 h-4" />;
      case "insight":
        return <AlertCircle className="w-4 h-4" />;
      default:
        return <Sparkles className="w-4 h-4" />;
    }
  };

  return (
    <div className="w-96 h-screen border-l border-border/50 bg-gradient-to-b from-background via-background to-background/95 flex flex-col backdrop-blur-xl">
      {/* Header */}
      <div className="p-6 border-b border-border/50">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 rounded-xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 border border-purple-500/30 relative">
            <Sparkles className="w-6 h-6 text-purple-400" />
            <div className="absolute -top-1 -right-1 w-3 h-3 bg-purple-500 rounded-full animate-pulse" />
          </div>
          <div>
            <h2 className="text-lg bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              Synapse AI
            </h2>
            <p className="text-xs text-muted-foreground">
              Monitoring {suggestions.length} insights
            </p>
          </div>
        </div>
      </div>

      {/* Activity Monitor */}
      <div className="p-4 border-b border-border/50">
        <div className="grid grid-cols-3 gap-3">
          <div className="p-3 rounded-lg bg-purple-500/10 border border-purple-500/20">
            <div className="text-xl text-purple-400">
              {suggestions.filter((s) => s.type === "create").length}
            </div>
            <div className="text-xs text-muted-foreground mt-1">Create</div>
          </div>
          <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/20">
            <div className="text-xl text-blue-400">
              {suggestions.filter((s) => s.type === "update").length}
            </div>
            <div className="text-xs text-muted-foreground mt-1">Update</div>
          </div>
          <div className="p-3 rounded-lg bg-cyan-500/10 border border-cyan-500/20">
            <div className="text-xl text-cyan-400">
              {suggestions.filter((s) => s.type === "insight").length}
            </div>
            <div className="text-xs text-muted-foreground mt-1">Insights</div>
          </div>
        </div>
      </div>

      {/* Suggestions */}
      <ScrollArea className="flex-1">
        <div className="p-4 space-y-3">
          {suggestions.map((suggestion, index) => (
            <motion.div
              key={suggestion.id}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              className="p-4 rounded-xl border border-border/50 bg-muted/30 hover:bg-muted/50 transition-all duration-300"
            >
              <div className="flex items-start gap-3 mb-3">
                <div className="p-2 rounded-lg bg-purple-500/10 border border-purple-500/20">
                  {getIcon(suggestion.type)}
                </div>
                <div className="flex-1">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h4 className="text-sm">{suggestion.title}</h4>
                    <Badge
                      className={`text-xs px-2 py-0 h-5 ${getPriorityColor(
                        suggestion.priority
                      )}`}
                    >
                      {suggestion.priority}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {suggestion.description}
                  </p>
                  <p className="text-xs text-muted-foreground/70 mt-2">
                    {suggestion.timestamp}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  onClick={() => onApplySuggestion(suggestion.id)}
                  className="flex-1 h-8 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white"
                >
                  Apply
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => onDismissSuggestion(suggestion.id)}
                  className="flex-1 h-8 hover:bg-muted"
                >
                  Dismiss
                </Button>
              </div>
            </motion.div>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
