import React, { useEffect, useRef, useState } from 'react';
import { DataSet } from 'vis-data';
import { Network } from 'vis-network/standalone';
import { KnowledgeGraphService, type GraphData } from '../../services/KnowledgeGraphService';

interface KnowledgeGraphViewerProps {
  projectId: string;
  onEntityClick?: (entityId: string) => void;
  onRelationshipClick?: (relationshipId: string) => void;
  height?: string;
}

export const KnowledgeGraphViewer: React.FC<KnowledgeGraphViewerProps> = ({
  projectId,
  onEntityClick,
  onRelationshipClick,
  height = '600px'
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const networkRef = useRef<Network | null>(null);
  const [graphData, setGraphData] = useState<GraphData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<string | null>(null);

  useEffect(() => {
    loadGraph();
  }, [projectId]);

  const loadGraph = async () => {
    setIsLoading(true);
    try {
      const data = await KnowledgeGraphService.getProjectGraph(projectId);
      setGraphData(data);
      renderGraph(data);
    } catch (error) {
      console.error('Error loading graph:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const renderGraph = (data: GraphData) => {
    if (!containerRef.current) return;

    const nodes = new DataSet(data.nodes);
    const edges = new DataSet(data.edges);

    const options = {
      nodes: {
        shape: 'dot',
        scaling: {
          min: 10,
          max: 50
        },
        font: {
          size: 14,
          color: '#333'
        },
        borderWidth: 2,
        borderWidthSelected: 4
      },
      edges: {
        width: 1,
        color: { color: '#848484', highlight: '#3B82F6' },
        arrows: {
          to: { enabled: true, scaleFactor: 0.5 }
        },
        smooth: {
          type: 'continuous',
          roundness: 0.5
        },
        font: {
          size: 11,
          color: '#666',
          strokeWidth: 0
        }
      },
      physics: {
        enabled: true,
        barnesHut: {
          gravitationalConstant: -8000,
          centralGravity: 0.3,
          springLength: 150,
          springConstant: 0.04,
          damping: 0.09,
          avoidOverlap: 0.1
        },
        stabilization: {
          iterations: 200,
          updateInterval: 25
        }
      },
      interaction: {
        hover: true,
        tooltipDelay: 200,
        zoomView: true,
        dragView: true
      }
    };

    networkRef.current = new Network(containerRef.current, { nodes, edges }, options);

    // Event listeners
    networkRef.current.on('click', (params) => {
      if (params.nodes.length > 0) {
        const nodeId = params.nodes[0];
        onEntityClick?.(nodeId);
      } else if (params.edges.length > 0) {
        const edgeId = params.edges[0];
        onRelationshipClick?.(edgeId);
      }
    });

    networkRef.current.on('hoverNode', () => {
      if (containerRef.current) {
        containerRef.current.style.cursor = 'pointer';
      }
    });

    networkRef.current.on('blurNode', () => {
      if (containerRef.current) {
        containerRef.current.style.cursor = 'default';
      }
    });
  };

  const handleSearch = async () => {
    if (!searchTerm.trim()) {
      loadGraph();
      return;
    }

    const results = await KnowledgeGraphService.searchEntities(
      projectId,
      searchTerm,
      filterType ? [filterType] : undefined
    );

    // Highlight matching nodes
    if (networkRef.current && results.length > 0) {
      const nodeIds = results.map(e => e.id);
      networkRef.current.selectNodes(nodeIds);
      networkRef.current.fit({ nodes: nodeIds, animation: true });
    }
  };

  const handleFilterByType = (type: string | null) => {
    setFilterType(type);

    if (!graphData || !networkRef.current) return;

    const filteredNodes = type
      ? graphData.nodes.filter(n => n.type === type)
      : graphData.nodes;

    const nodeIds = filteredNodes.map(n => n.id);

    // Update node visibility
    graphData.nodes.forEach(node => {
      if (networkRef.current?.body?.data?.nodes) {
        networkRef.current.body.data.nodes.update({
          id: node.id,
          hidden: type ? !nodeIds.includes(node.id) : false
        });
      }
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center" style={{ height }}>
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading knowledge graph...</p>
        </div>
      </div>
    );
  }

  if (!graphData || graphData.nodes.length === 0) {
    return (
      <div className="flex items-center justify-center" style={{ height }}>
        <div className="text-center">
          <p className="text-gray-600 mb-2">No knowledge graph data available</p>
          <p className="text-sm text-gray-500">Generate knowledge files with chunks to build the graph</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Controls */}
      <div className="p-4 border-b bg-white">
        <div className="flex items-center gap-4 mb-4">
          <div className="flex-1 flex gap-2">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="Search entities..."
              className="flex-1 px-3 py-2 border rounded-lg"
            />
            <button
              onClick={handleSearch}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Search
            </button>
          </div>

          <button
            onClick={loadGraph}
            className="px-3 py-2 border rounded-lg hover:bg-gray-50"
            title="Reset view"
          >
            Reset
          </button>
        </div>

        {/* Type filters */}
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => handleFilterByType(null)}
            className={`px-3 py-1 rounded-full text-sm ${filterType === null
                ? 'bg-gray-800 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
          >
            All ({graphData.stats.totalEntities})
          </button>
          {Object.entries(graphData.stats.entityTypes).map(([type, count]) => (
            <button
              key={type}
              onClick={() => handleFilterByType(type)}
              className={`px-3 py-1 rounded-full text-sm ${filterType === type
                  ? 'bg-blue-600 text-white'
                  : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                }`}
            >
              {type} ({count})
            </button>
          ))}
        </div>
      </div>

      {/* Graph container */}
      <div ref={containerRef} style={{ height, flex: 1 }} className="bg-gray-50" />

      {/* Stats footer */}
      <div className="p-3 border-t bg-white text-sm text-gray-600">
        <div className="flex justify-between">
          <span>{graphData.stats.totalEntities} entities</span>
          <span>{graphData.stats.totalRelationships} relationships</span>
        </div>
      </div>
    </div>
  );
};


