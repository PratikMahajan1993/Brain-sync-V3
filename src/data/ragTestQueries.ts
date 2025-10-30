/**
 * RAG Test Queries Data
 * Parsed from docs/RAG_TEST_QUERIES.md
 */

import type { QueryCategory } from '../types/rag-testing';

export const RAG_TEST_QUERIES: QueryCategory[] = [
  {
    id: 'direct-retrieval',
    name: 'Direct Retrieval Queries',
    subcategories: [
      {
        id: 'ui-ux-related',
        name: 'UI/UX Related',
        queries: [
          'What are the key pain points in CNC machining workflows?',
          'What are the core principles of the UI/UX design system?',
          'What are the Principle of Minimal Cognitive Load guidelines?',
          'What accessibility standards does the design system follow?'
        ]
      },
      {
        id: 'system-overview',
        name: 'System Overview',
        queries: [
          'What is the primary goal of the OptiFact AI ERP system?',
          'What technology stack is used for the backend?',
          'What database does the system use for transactional data?'
        ]
      },
      {
        id: 'user-personas',
        name: 'User Personas',
        queries: [
          'What are the different user personas for the Predictive Maintenance feature?',
          'Who is Maria, the Maintenance Manager, and what are her goals?',
          'Describe the Machine Operator persona (Carlos).'
        ]
      }
    ]
  },
  {
    id: 'technical-architecture',
    name: 'Technical & Architecture Queries',
    subcategories: [
      {
        id: 'architecture-infrastructure',
        name: 'Architecture & Infrastructure',
        queries: [
          'Explain the microservices architecture of the OptiFact ERP system.',
          'What technology stack is selected for the OptiFact AI ERP?',
          'How does the system handle service communication between microservices?',
          'What is the role of the API Gateway in the system architecture?',
          'What are the core data entities in the system?'
        ]
      },
      {
        id: 'data-management',
        name: 'Data Management',
        queries: [
          'How does the system handle data ingestion from factory floor equipment?',
          'What data storage solutions are used for transactional vs. analytical data?',
          'Explain the data acquisition and preprocessing strategy.',
          'What data pipeline tools are mentioned for streaming data?'
        ]
      },
      {
        id: 'ai-ml-implementation',
        name: 'AI/ML Implementation',
        queries: [
          'What is the proposed model architecture for predictive maintenance?',
          'What are the different AI model types used in the system?',
          'Explain the AI/ML model development process.',
          'What API endpoint structure is used for AI predictions?',
          'What are the key performance indicators for AI models?'
        ]
      }
    ]
  },
  {
    id: 'ui-ux-design',
    name: 'UI/UX Design & User Experience',
    subcategories: [
      {
        id: 'design-principles',
        name: 'Design Principles',
        queries: [
          'What are the core principles of the UI/UX design system?',
          'How should the interface minimize cognitive load?',
          'What is the Principle of Task-Oriented Workflow?',
          'Explain the component library and atomic design approach.'
        ]
      },
      {
        id: 'user-interaction',
        name: 'User Interaction',
        queries: [
          'How should AI recommendations be presented to users?',
          'What are the best practices for data entry in the ERP system?',
          'How should progressive disclosure be implemented?',
          'What are the guidelines for AI-enhanced user experience?',
          'How should the system present suggestion cards?'
        ]
      },
      {
        id: 'visual-design',
        name: 'Visual Design',
        queries: [
          'What typography standards are specified for the system?',
          'What iconography guidelines are provided?',
          'Explain the color scheme and accessibility considerations.'
        ]
      }
    ]
  },
  {
    id: 'cross-document-reasoning',
    name: 'Cross-Document Reasoning Queries',
    subcategories: [
      {
        id: 'system-integration',
        name: 'System Integration',
        queries: [
          'How does the system architecture support the Predictive Maintenance feature?',
          'How should the UI/UX design principles be applied to display AI predictions?',
          'What data is needed to train the predictive maintenance AI model, and where does it come from?',
          'How do the manufacturing process workflows integrate with the system architecture?'
        ]
      },
      {
        id: 'workflow-understanding',
        name: 'Workflow Understanding',
        queries: [
          'Describe how CNC machining workflows connect to the ERP system.',
          'How does the AI processing pipeline interact with the UI components?',
          'What is the data flow from sensors to user dashboards?',
          'How do data requirements influence the architecture design?'
        ]
      }
    ]
  },
  {
    id: 'ai-ml-operations',
    name: 'AI/ML Operations & MLOps',
    subcategories: [
      {
        id: 'model-lifecycle',
        name: 'Model Lifecycle',
        queries: [
          'Explain the MLOps lifecycle for the predictive maintenance model.',
          'What evaluation metrics are used to measure model performance?',
          'What is the baseline model used for comparison?',
          'How is model performance validated in production?'
        ]
      },
      {
        id: 'model-specification',
        name: 'Model Specification',
        queries: [
          'What is the proposed model architecture and why is it chosen?',
          'What data requirements are needed for model training?',
          'How is the model exposed as a microservice?',
          'What is the API structure for AI model services?',
          'What are the request and response formats for predictions?'
        ]
      },
      {
        id: 'training-evaluation',
        name: 'Training & Evaluation',
        queries: [
          'What is the training strategy for the AI models?',
          'What evaluation metrics will be used?',
          'How will the model\'s performance be compared to baseline?',
          'What are the key performance indicators for the AI models?'
        ]
      }
    ]
  },
  {
    id: 'business-value',
    name: 'Business Value & Implementation',
    subcategories: [
      {
        id: 'feature-details',
        name: 'Feature Details',
        queries: [
          'What are the success metrics and ROI for the Predictive Maintenance feature?',
          'What are the key personas and their goals for the Predictive Maintenance module?',
          'What are the acceptance criteria for the Predictive Maintenance feature?',
          'What is the technical foundation of the Predictive Maintenance feature?'
        ]
      },
      {
        id: 'use-cases',
        name: 'Use Cases',
        queries: [
          'What AI use cases are planned for initial implementation?',
          'How does the system address CNC machining workflow challenges?',
          'What are the key pain points the system aims to solve?',
          'How does predictive maintenance generate ROI?'
        ]
      },
      {
        id: 'requirements',
        name: 'Requirements',
        queries: [
          'What data ecosystem integrations are required for the ERP?',
          'What are the functional requirements for the ERP modules?',
          'What are the non-functional acceptance criteria?',
          'What data sources are needed for the AI models?'
        ]
      }
    ]
  },
  {
    id: 'complex-reasoning',
    name: 'Complex Multi-Step Reasoning',
    subcategories: [
      {
        id: 'user-journey',
        name: 'User Journey',
        queries: [
          'Describe how a user would discover and act on an AI-generated maintenance recommendation.',
          'Walk through the complete workflow from sensor data collection to actionable insight.',
          'How would Maria use the system to optimize her maintenance budget?',
          'Explain how a machine operator would interact with predictive alerts.'
        ]
      },
      {
        id: 'data-flow',
        name: 'Data Flow',
        queries: [
          'What data flows from the factory floor sensors to the AI model, and how is it processed?',
          'Describe the complete data journey from factory sensors to user dashboard.',
          'How is real-time data integrated with the predictive models?',
          'How does streaming data connect to the analytical database?'
        ]
      },
      {
        id: 'system-integration',
        name: 'System Integration',
        queries: [
          'Explain how the AI enhancements fit into the overall user experience.',
          'How does the system integrate AI insights with traditional ERP workflows?',
          'How does the system optimize resource allocation in manufacturing?',
          'Describe how the microservices architecture enables AI capabilities.'
        ]
      }
    ]
  },
  {
    id: 'edge-cases',
    name: 'Edge Cases & Error Handling',
    subcategories: [
      {
        id: 'data-quality',
        name: 'Data Quality',
        queries: [
          'What happens when sensor data is incomplete or missing?',
          'How does the system handle data validation issues?',
          'What are the reliability and performance requirements for real-time AI predictions?',
          'How does the system ensure data quality for AI model training?'
        ]
      },
      {
        id: 'system-robustness',
        name: 'System Robustness',
        queries: [
          'How does the system handle data from different types of manufacturing equipment?',
          'How should the system present contradictory AI recommendations to users?',
          'What happens if the AI model fails or returns an error?',
          'How does the system handle network interruptions in data ingestion?'
        ]
      },
      {
        id: 'user-experience',
        name: 'User Experience',
        queries: [
          'What happens if AI recommendations are incorrect or misleading?',
          'How should users provide feedback on AI suggestions?',
          'How does the system handle users who disagree with AI recommendations?',
          'What are the fallback mechanisms if AI services are unavailable?'
        ]
      }
    ]
  },
  {
    id: 'comparative',
    name: 'Comparative & Analytical Queries',
    subcategories: [
      {
        id: 'role-comparison',
        name: 'Role Comparison',
        queries: [
          'Compare the roles of Maria (Maintenance Manager) and Carlos (Machine Operator) in using the Predictive Maintenance feature.',
          'How do the information needs differ between maintenance managers and operators?',
          'What are the different interfaces required for different user personas?'
        ]
      },
      {
        id: 'technical-comparison',
        name: 'Technical Comparison',
        queries: [
          'What are the differences between the baseline and AI-enhanced approaches to maintenance scheduling?',
          'Compare the data requirements for different AI use cases.',
          'How do different AI models integrate into the system architecture?'
        ]
      }
    ]
  },
  {
    id: 'open-ended',
    name: 'Open-Ended & Exploratory Queries',
    subcategories: [
      {
        id: 'business-insights',
        name: 'Business Insights',
        queries: [
          'What are the main opportunities for AI in manufacturing workflows?',
          'How can predictive maintenance transform manufacturing operations?',
          'What is the overall vision for the OptiFact AI ERP?',
          'How does the system differentiate from traditional ERPs?'
        ]
      },
      {
        id: 'strategy-planning',
        name: 'Strategy & Planning',
        queries: [
          'What are the next steps for implementing the OptiFact AI ERP?',
          'How should the project be managed to ensure successful delivery?',
          'What are the critical success factors for the project?',
          'What challenges might arise during implementation?'
        ]
      },
      {
        id: 'design-philosophy',
        name: 'Design Philosophy',
        queries: [
          'How should the system balance predictive insights with user control and decision-making?',
          'What is the design philosophy behind the ergonomic UI/UX system?',
          'How should the system build trust with users regarding AI recommendations?',
          'Explain the relationship between AI capabilities and user empowerment.'
        ]
      }
    ]
  }
];

