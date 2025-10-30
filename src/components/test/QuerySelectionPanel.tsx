import { ChevronDown, ChevronRight, Plus, Search } from 'lucide-react';
import React, { useState } from 'react';
import { RAG_TEST_QUERIES } from '../../data/ragTestQueries';

interface QuerySelectionPanelProps {
  selectedQuery: string;
  onSelectQuery: (query: string, category: string, subcategory?: string) => void;
  onAddCustomQuery?: () => void;
}

export const QuerySelectionPanel: React.FC<QuerySelectionPanelProps> = ({
  selectedQuery,
  onSelectQuery,
  onAddCustomQuery
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [expandedSubcategories, setExpandedSubcategories] = useState<Set<string>>(new Set());

  const toggleCategory = (categoryId: string) => {
    setExpandedCategories(prev => {
      const newSet = new Set(prev);
      if (newSet.has(categoryId)) {
        newSet.delete(categoryId);
      } else {
        newSet.add(categoryId);
      }
      return newSet;
    });
  };

  const toggleSubcategory = (subcategoryId: string) => {
    setExpandedSubcategories(prev => {
      const newSet = new Set(prev);
      if (newSet.has(subcategoryId)) {
        newSet.delete(subcategoryId);
      } else {
        newSet.add(subcategoryId);
      }
      return newSet;
    });
  };

  // Filter queries based on search term
  const filteredCategories = RAG_TEST_QUERIES.map(category => {
    if (!searchTerm) return category;

    const filteredSubcategories = category.subcategories
      .map(subcat => {
        const filteredQueries = subcat.queries.filter(query =>
          query.toLowerCase().includes(searchTerm.toLowerCase())
        );
        return { ...subcat, queries: filteredQueries };
      })
      .filter(subcat => subcat.queries.length > 0);

    return { ...category, subcategories: filteredSubcategories };
  }).filter(category => category.subcategories.length > 0);

  return (
    <div className="flex flex-col h-full bg-white border-r border-gray-200">
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-gray-800">Query Library</h2>
          {onAddCustomQuery && (
            <button
              onClick={onAddCustomQuery}
              className="flex items-center space-x-1 px-3 py-1.5 text-sm font-medium text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors"
            >
              <Plus size={16} />
              <span>Add</span>
            </button>
          )}
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Search queries..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Query List */}
      <div className="flex-1 overflow-y-auto p-2">
        {filteredCategories.map(category => (
          <div key={category.id} className="mb-2">
            {/* Category Header */}
            <button
              onClick={() => toggleCategory(category.id)}
              className="w-full flex items-center justify-between px-3 py-2 text-left hover:bg-gray-50 rounded-lg transition-colors group"
            >
              <div className="flex items-center space-x-2">
                {expandedCategories.has(category.id) ? (
                  <ChevronDown size={18} className="text-gray-500" />
                ) : (
                  <ChevronRight size={18} className="text-gray-500" />
                )}
                <span className="font-medium text-gray-700">{category.name}</span>
              </div>
              <span className="text-xs text-gray-500">
                {category.subcategories.reduce((sum, sub) => sum + sub.queries.length, 0)}
              </span>
            </button>

            {/* Subcategories */}
            {expandedCategories.has(category.id) && (
              <div className="ml-4 mt-1 space-y-1">
                {category.subcategories.map(subcategory => (
                  <div key={subcategory.id}>
                    {/* Subcategory Header */}
                    <button
                      onClick={() => toggleSubcategory(subcategory.id)}
                      className="w-full flex items-center justify-between px-3 py-1.5 text-left hover:bg-gray-50 rounded transition-colors"
                    >
                      <div className="flex items-center space-x-2">
                        {expandedSubcategories.has(subcategory.id) ? (
                          <ChevronDown size={16} className="text-gray-400" />
                        ) : (
                          <ChevronRight size={16} className="text-gray-400" />
                        )}
                        <span className="text-sm text-gray-600">{subcategory.name}</span>
                      </div>
                      <span className="text-xs text-gray-400">{subcategory.queries.length}</span>
                    </button>

                    {/* Queries */}
                    {expandedSubcategories.has(subcategory.id) && (
                      <div className="ml-4 mt-1 space-y-1">
                        {subcategory.queries.map((query, index) => (
                          <button
                            key={index}
                            onClick={() => onSelectQuery(query, category.name, subcategory.name)}
                            className={`w-full px-3 py-2 text-left text-sm rounded-lg transition-colors ${selectedQuery === query
                                ? 'bg-blue-100 text-blue-900 border border-blue-300'
                                : 'text-gray-700 hover:bg-gray-50'
                              }`}
                          >
                            <span className="line-clamp-2">{query}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}

        {filteredCategories.length === 0 && (
          <div className="flex items-center justify-center h-32 text-gray-500">
            <p className="text-sm">No queries found matching "{searchTerm}"</p>
          </div>
        )}
      </div>
    </div>
  );
};

