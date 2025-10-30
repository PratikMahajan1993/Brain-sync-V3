import { Bot, Brain, FileText, Paperclip, Plus, Send, Sparkles, User } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { Textarea } from '../components/ui/Textarea';

interface Agent {
  id: string;
  name: string;
  specialty: string;
  active: boolean;
}

interface Message {
  id: string;
  sender: 'user' | 'agent';
  content: string;
  timestamp: string;
}

interface KnowledgeFile {
  id: string;
  name: string;
  type: string;
  lastUpdated: string;
}

interface Suggestion {
  id: string;
  title: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
}

const mockAgents: Agent[] = [
  { id: '1', name: 'Strategy AI', specialty: 'Product Strategy & Planning', active: true },
  { id: '2', name: 'Design AI', specialty: 'UX/UI Design & Research', active: true },
  { id: '3', name: 'Tech AI', specialty: 'Technical Architecture', active: false },
  { id: '4', name: 'Marketing AI', specialty: 'Go-to-Market Strategy', active: true },
];

const mockFiles: KnowledgeFile[] = [
  { id: '1', name: 'Product Requirements', type: 'PRD', lastUpdated: '2h ago' },
  { id: '2', name: 'User Research Findings', type: 'Research', lastUpdated: '5h ago' },
  { id: '3', name: 'Technical Specifications', type: 'Specs', lastUpdated: '1d ago' },
];

const mockSuggestions: Suggestion[] = [
  { id: '1', title: 'Create Feature Roadmap', description: 'Prioritize MVP features into a roadmap.', priority: 'high' },
  { id: '2', title: 'Update Technical Specs', description: 'Reflect API gateway decisions in specs.', priority: 'medium' },
];

export const BrainstormPage: React.FC = () => {
  const [selectedAgentId, setSelectedAgentId] = useState<string>('1');
  const [synapseActive, setSynapseActive] = useState<boolean>(true);
  const [messages, setMessages] = useState<Message[]>([
    { id: '1', sender: 'agent', content: "Hello! I'm Strategy AI. How can I help you brainstorm today?", timestamp: '10:30' }
  ]);
  const [input, setInput] = useState('');

  const selectedAgent = useMemo(() => mockAgents.find(a => a.id === selectedAgentId)!, [selectedAgentId]);

  const handleSend = () => {
    const text = input.trim();
    if (!text) return;
    const ts = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setMessages(prev => [...prev, { id: String(Date.now()), sender: 'user', content: text, timestamp: ts }]);
    setInput('');
    setTimeout(() => {
      setMessages(prev => [...prev, { id: String(Date.now() + 1), sender: 'agent', content: `Let’s explore: ${text.slice(0, 48)}...`, timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }]);
    }, 600);
  };

  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="w-80 border-r border-border/50 bg-gradient-to-b from-bg via-bg to-bg/95 backdrop-blur-xl text-text">
        <div className="p-6 border-b border-border/50">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-500/20 border border-cyan-500/30">
              <Brain className="w-6 h-6 text-cyan-400" />
            </div>
            <h1 className="text-xl bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent">BrainSync</h1>
          </div>
          <p className="text-xs text-textMuted">Collaborative AI Brainstorming</p>
        </div>

        <div className="p-4">
          <button onClick={() => setSynapseActive(v => !v)} className={`w-full p-4 rounded-xl border transition-all duration-300 ${synapseActive ? 'bg-gradient-to-br from-purple-500/20 to-pink-500/20 border-purple-500/50 shadow-lg shadow-purple-500/20' : 'bg-surface/60 border-border/50 hover:bg-surface/80'}`}>
            <div className="flex items-center gap-3 mb-2">
              <Sparkles className={synapseActive ? 'w-5 h-5 text-purple-400' : 'w-5 h-5 text-textMuted'} />
              <span className="text-sm">Synapse AI</span>
            </div>
            <p className="text-xs text-textMuted text-left">Monitoring & Suggestions</p>
          </button>
        </div>

        <div className="px-4 pb-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm text-textMuted">AI Agents</h3>
            <Button variant="ghost" size="sm" className="h-6 px-2"><Plus className="w-4 h-4" /></Button>
          </div>
          <div className="space-y-2">
            {mockAgents.map(agent => (
              <button key={agent.id} onClick={() => setSelectedAgentId(agent.id)} className={`w-full p-3 rounded-lg border transition-all duration-300 text-left ${selectedAgentId === agent.id ? 'bg-gradient-to-br from-cyan-500/20 to-blue-500/20 border-cyan-500/50 shadow-lg' : 'bg-surface/60 border-border/50 hover:bg-surface/80'}`}>
                <div className="flex items-center gap-2">
                  <span className="text-sm">{agent.name}</span>
                  {agent.active && <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />}
                </div>
                <p className="text-xs text-textMuted mt-1">{agent.specialty}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="px-4 pb-6">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm text-textMuted">Knowledge Files</h3>
            <Button variant="ghost" size="sm" className="h-6 px-2"><Plus className="w-4 h-4" /></Button>
          </div>
          <div className="space-y-2">
            {mockFiles.map(file => (
              <div key={file.id} className="w-full p-3 rounded-lg border border-border/50 bg-surface/60 hover:bg-surface/80 transition-all duration-300">
                <div className="flex items-start gap-3">
                  <FileText className="w-4 h-4 text-textMuted mt-0.5" />
                  <div className="text-left flex-1">
                    <div className="text-sm">{file.name}</div>
                    <div className="flex items-center gap-2 mt-1 text-xs text-textMuted">
                      <span className="px-2 py-0.5 rounded bg-surface2 border border-border/50">{file.type}</span>
                      <span>{file.lastUpdated}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </aside>

      {/* Main chat */}
      <section className="flex-1 flex flex-col">
        <div className="border-b border-border/50 bg-gradient-to-r from-bg via-bg to-bg/95 backdrop-blur-xl p-4 text-text">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-500/20 border border-cyan-500/30">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg">{selectedAgent.name}</h2>
              <p className="text-xs text-textMuted">Active Session</p>
            </div>
          </div>
        </div>

        <div className="flex-1 p-6 overflow-y-auto">
          <div className="space-y-6 max-w-4xl mx-auto">
            {messages.map((m) => (
              <div key={m.id} className={`flex gap-4 ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                {m.sender === 'agent' && (
                  <div className="w-10 h-10 rounded-xl border border-border/50 flex items-center justify-center bg-gradient-to-br from-cyan-500/20 to-blue-500/20">
                    <Bot className="w-5 h-5" />
                  </div>
                )}
                <div className={`max-w-2xl ${m.sender === 'user' ? 'text-right' : 'text-left'}`}>
                  <div className={`inline-block p-4 rounded-2xl border ${m.sender === 'user' ? 'bg-gradient-to-br from-cyan-500/20 to-blue-500/20 border-cyan-500/30' : 'bg-surface/70 border-border/50'}`}>
                    <p className="whitespace-pre-wrap">{m.content}</p>
                  </div>
                  <p className="text-xs text-textMuted mt-2 px-2">{m.timestamp}</p>
                </div>
                {m.sender === 'user' && (
                  <div className="w-10 h-10 rounded-xl border border-border/50 flex items-center justify-center bg-gradient-to-br from-cyan-500/30 to-blue-500/30">
                    <User className="w-5 h-5" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="border-t border-border/50 p-4 bg-gradient-to-t from-bg via-bg to-bg/95 backdrop-blur-xl">
          <div className="max-w-4xl mx-auto">
            <div className="relative">
              <Textarea value={input} onChange={(e) => setInput(e.target.value)} placeholder={`Brainstorm with ${selectedAgent.name}...`} className="pr-24 min-h-[60px] resize-none" />
              <div className="absolute right-2 bottom-2 flex gap-2">
                <Button variant="ghost" size="sm" className="h-9 px-2"><Paperclip className="w-4 h-4" /></Button>
                <Button onClick={handleSend} size="sm" className="h-9 px-3"><Send className="w-4 h-4" /></Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Synapse suggestions side panel */}
      {synapseActive && (
        <aside className="w-96 border-l border-border/50 bg-gradient-to-b from-bg via-bg to-bg/95 backdrop-blur-xl p-4 hidden lg:block">
          <h3 className="text-sm text-textMuted mb-3">Suggestions</h3>
          <div className="space-y-3">
            {mockSuggestions.map(s => (
              <Card key={s.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{s.title}</span>
                    <span className={`text-xs px-2 py-0.5 rounded border ${s.priority === 'high' ? 'bg-red-500/20 text-red-400 border-red-500/30' : s.priority === 'medium' ? 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' : 'bg-green-500/20 text-green-400 border-green-500/30'}`}>{s.priority}</span>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-textMuted mb-3">{s.description}</p>
                  <div className="flex gap-2">
                    <Button size="sm">Apply</Button>
                    <Button size="sm" variant="outline">Dismiss</Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </aside>
      )}
    </div>
  );
}

export default BrainstormPage;


