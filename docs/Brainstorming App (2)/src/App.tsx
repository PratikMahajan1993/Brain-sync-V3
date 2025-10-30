import { useState } from "react";
import { Sidebar } from "./components/Sidebar";
import { ChatArea } from "./components/ChatArea";
import { SynapseMonitor } from "./components/SynapseMonitor";
import { LoginScreen } from "./components/LoginScreen";

interface Agent {
  id: string;
  name: string;
  specialty: string;
  color: string;
  active: boolean;
}

interface Message {
  id: string;
  sender: "user" | "agent";
  content: string;
  timestamp: string;
  agentName?: string;
}

interface KnowledgeFile {
  id: string;
  name: string;
  type: string;
  lastUpdated: string;
}

interface Suggestion {
  id: string;
  type: "create" | "update" | "insight";
  title: string;
  description: string;
  priority: "high" | "medium" | "low";
  timestamp: string;
}

// Mock data
const mockAgents: Agent[] = [
  {
    id: "1",
    name: "Strategy AI",
    specialty: "Product Strategy & Planning",
    color: "from-blue-500/20 to-cyan-500/20",
    active: true,
  },
  {
    id: "2",
    name: "Design AI",
    specialty: "UX/UI Design & Research",
    color: "from-purple-500/20 to-pink-500/20",
    active: true,
  },
  {
    id: "3",
    name: "Tech AI",
    specialty: "Technical Architecture",
    color: "from-green-500/20 to-emerald-500/20",
    active: false,
  },
  {
    id: "4",
    name: "Marketing AI",
    specialty: "Go-to-Market Strategy",
    color: "from-orange-500/20 to-red-500/20",
    active: true,
  },
];

const mockKnowledgeFiles: KnowledgeFile[] = [
  {
    id: "1",
    name: "Product Requirements",
    type: "PRD",
    lastUpdated: "2h ago",
  },
  {
    id: "2",
    name: "User Research Findings",
    type: "Research",
    lastUpdated: "5h ago",
  },
  {
    id: "3",
    name: "Technical Specifications",
    type: "Specs",
    lastUpdated: "1d ago",
  },
  {
    id: "4",
    name: "Market Analysis",
    type: "Analysis",
    lastUpdated: "2d ago",
  },
];

const mockSuggestions: Suggestion[] = [
  {
    id: "1",
    type: "create",
    title: "Create Feature Roadmap",
    description:
      "Based on the discussion about MVP features, a feature roadmap document would help prioritize development.",
    priority: "high",
    timestamp: "2 min ago",
  },
  {
    id: "2",
    type: "update",
    title: "Update Technical Specs",
    description:
      "New architecture decisions discussed. Update the technical specifications to reflect API gateway pattern.",
    priority: "medium",
    timestamp: "15 min ago",
  },
  {
    id: "3",
    type: "insight",
    title: "Pattern Detected",
    description:
      "Multiple conversations mention user onboarding. Consider consolidating insights into a dedicated file.",
    priority: "low",
    timestamp: "1h ago",
  },
];

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState("1");
  const [synapseActive, setSynapseActive] = useState(true);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      sender: "agent",
      content:
        "Hello! I'm Strategy AI, specialized in product strategy and planning. How can I help you brainstorm today?",
      timestamp: "10:30 AM",
      agentName: "Strategy AI",
    },
    {
      id: "2",
      sender: "user",
      content:
        "I'm working on a new feature for our mobile app. We want to add a social sharing component but I'm not sure about the best approach.",
      timestamp: "10:32 AM",
    },
    {
      id: "3",
      sender: "agent",
      content:
        "Great! Let's break this down. First, what's the primary goal of the social sharing feature? Are you looking to increase user engagement, drive acquisition, or both? Also, have you considered which platforms you want to integrate with?",
      timestamp: "10:33 AM",
      agentName: "Strategy AI",
    },
  ]);
  const [suggestions, setSuggestions] = useState<Suggestion[]>(mockSuggestions);

  const currentAgent = mockAgents.find((agent) => agent.id === selectedAgent);

  const handleSendMessage = (content: string) => {
    const newMessage: Message = {
      id: Date.now().toString(),
      sender: "user",
      content,
      timestamp: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    setMessages([...messages, newMessage]);

    // Simulate agent response
    setTimeout(() => {
      const agentMessage: Message = {
        id: (Date.now() + 1).toString(),
        sender: "agent",
        content: `I understand your point about "${content.slice(
          0,
          50
        )}...". Let me help you explore this further. What specific aspects would you like to focus on?`,
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        agentName: currentAgent?.name,
      };
      setMessages((prev) => [...prev, agentMessage]);
    }, 1000);
  };

  const handleAgentSelect = (agentId: string) => {
    setSelectedAgent(agentId);
    const agent = mockAgents.find((a) => a.id === agentId);
    setMessages([
      {
        id: Date.now().toString(),
        sender: "agent",
        content: `Hello! I'm ${agent?.name}, specialized in ${agent?.specialty}. How can I assist you today?`,
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        agentName: agent?.name,
      },
    ]);
  };

  const handleApplySuggestion = (id: string) => {
    setSuggestions(suggestions.filter((s) => s.id !== id));
    // In a real app, this would create/update knowledge files
  };

  const handleDismissSuggestion = (id: string) => {
    setSuggestions(suggestions.filter((s) => s.id !== id));
  };

  const handleLogin = () => {
    setIsLoggedIn(true);
  };

  if (!isLoggedIn) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  return (
    <div className="dark min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-foreground flex">
      <Sidebar
        agents={mockAgents}
        knowledgeFiles={mockKnowledgeFiles}
        selectedAgent={selectedAgent}
        onAgentSelect={handleAgentSelect}
        onKnowledgeFileClick={() => {}}
        synapseActive={synapseActive}
        onSynapseClick={() => setSynapseActive(!synapseActive)}
      />
      <ChatArea
        agentName={currentAgent?.name || "AI Agent"}
        agentColor={currentAgent?.color || "from-blue-500/20 to-cyan-500/20"}
        messages={messages}
        onSendMessage={handleSendMessage}
      />
      {synapseActive && (
        <SynapseMonitor
          suggestions={suggestions}
          onApplySuggestion={handleApplySuggestion}
          onDismissSuggestion={handleDismissSuggestion}
        />
      )}
    </div>
  );
}
