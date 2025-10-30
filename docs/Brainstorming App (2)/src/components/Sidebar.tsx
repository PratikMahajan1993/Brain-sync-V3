import { Brain, FileText, Plus, Sparkles } from "lucide-react";
import { Button } from "./ui/button";
import { ScrollArea } from "./ui/scroll-area";
import { Badge } from "./ui/badge";

interface Agent {
  id: string;
  name: string;
  specialty: string;
  color: string;
  active: boolean;
}

interface KnowledgeFile {
  id: string;
  name: string;
  type: string;
  lastUpdated: string;
}

interface SidebarProps {
  agents: Agent[];
  knowledgeFiles: KnowledgeFile[];
  selectedAgent: string;
  onAgentSelect: (agentId: string) => void;
  onKnowledgeFileClick: () => void;
  synapseActive: boolean;
  onSynapseClick: () => void;
}

export function Sidebar({
  agents,
  knowledgeFiles,
  selectedAgent,
  onAgentSelect,
  onKnowledgeFileClick,
  synapseActive,
  onSynapseClick,
}: SidebarProps) {
  return (
    <div className="w-80 h-screen border-r border-border/50 bg-gradient-to-b from-background via-background to-background/95 flex flex-col backdrop-blur-xl">
      {/* Header */}
      <div className="p-6 border-b border-border/50">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-500/20 border border-cyan-500/30">
            <Brain className="w-6 h-6 text-cyan-400" />
          </div>
          <h1 className="text-xl bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent">
            BrainSync
          </h1>
        </div>
        <p className="text-xs text-muted-foreground">
          Collaborative AI Brainstorming
        </p>
      </div>

      <ScrollArea className="flex-1">
        {/* Synapse AI Monitor */}
        <div className="p-4">
          <button
            onClick={onSynapseClick}
            className={`w-full p-4 rounded-xl border transition-all duration-300 ${
              synapseActive
                ? "bg-gradient-to-br from-purple-500/20 to-pink-500/20 border-purple-500/50 shadow-lg shadow-purple-500/20"
                : "bg-muted/30 border-border/50 hover:bg-muted/50"
            }`}
          >
            <div className="flex items-center gap-3 mb-2">
              <Sparkles
                className={`w-5 h-5 ${
                  synapseActive ? "text-purple-400" : "text-muted-foreground"
                }`}
              />
              <span className="text-sm">Synapse AI</span>
            </div>
            <p className="text-xs text-muted-foreground text-left">
              Monitoring & Suggestions
            </p>
          </button>
        </div>

        {/* AI Agents */}
        <div className="px-4 pb-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm text-muted-foreground">AI Agents</h3>
            <Button variant="ghost" size="icon" className="h-6 w-6">
              <Plus className="w-4 h-4" />
            </Button>
          </div>
          <div className="space-y-2">
            {agents.map((agent) => (
              <button
                key={agent.id}
                onClick={() => onAgentSelect(agent.id)}
                className={`w-full p-3 rounded-lg border transition-all duration-300 ${
                  selectedAgent === agent.id
                    ? `bg-gradient-to-br ${agent.color} border-opacity-50 shadow-lg`
                    : "bg-muted/30 border-border/50 hover:bg-muted/50"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="text-left">
                    <div className="flex items-center gap-2">
                      <span className="text-sm">{agent.name}</span>
                      {agent.active && (
                        <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {agent.specialty}
                    </p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Knowledge Files */}
        <div className="px-4 pb-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm text-muted-foreground">Knowledge Files</h3>
            <Button variant="ghost" size="icon" className="h-6 w-6">
              <Plus className="w-4 h-4" />
            </Button>
          </div>
          <div className="space-y-2">
            {knowledgeFiles.map((file) => (
              <button
                key={file.id}
                onClick={onKnowledgeFileClick}
                className="w-full p-3 rounded-lg border border-border/50 bg-muted/30 hover:bg-muted/50 transition-all duration-300"
              >
                <div className="flex items-start gap-3">
                  <FileText className="w-4 h-4 text-muted-foreground mt-0.5" />
                  <div className="text-left flex-1">
                    <div className="text-sm">{file.name}</div>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge
                        variant="secondary"
                        className="text-xs px-2 py-0 h-5"
                      >
                        {file.type}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {file.lastUpdated}
                      </span>
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </ScrollArea>
    </div>
  );
}
