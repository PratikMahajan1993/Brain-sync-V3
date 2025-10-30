import { CapturedData, Message } from '../types/qna-bootstrap';

export class TestDataGenerator {
  /**
   * Generate test conversation messages for different scenarios
   */
  static generateTestConversations(): Record<string, Message[]> {
    return {
      // Scenario 1: Factory Pulse ERP (the current failing case)
      factoryPulse: [
        {
          id: '1',
          role: 'user',
          content: 'The name of my project is Factory Pulse',
          timestamp: new Date()
        },
        {
          id: '2',
          role: 'assistant',
          content: 'Great! I captured "Factory Pulse" as your project name. Can you tell me more about what Factory Pulse does?',
          timestamp: new Date()
        },
        {
          id: '3',
          role: 'user',
          content: 'Factory pulse will be a Ergonomic, economical and smart ERP system for SMEs in India',
          timestamp: new Date()
        }
      ],

      // Scenario 2: Complete project description
      completeProject: [
        {
          id: '1',
          role: 'user',
          content: 'I want to create a project called "Smart Home Hub"',
          timestamp: new Date()
        },
        {
          id: '2',
          role: 'assistant',
          content: 'Excellent! "Smart Home Hub" sounds interesting. What does it do?',
          timestamp: new Date()
        },
        {
          id: '3',
          role: 'user',
          content: 'It\'s an AI-powered home automation system that learns user preferences and controls all smart devices. Features include voice control, energy optimization, security monitoring, and predictive maintenance. Target audience is tech-savvy homeowners and property managers.',
          timestamp: new Date()
        }
      ],

      // Scenario 3: Minimal input
      minimalInput: [
        {
          id: '1',
          role: 'user',
          content: 'I need help with a project',
          timestamp: new Date()
        }
      ],

      // Scenario 4: Technical project
      technicalProject: [
        {
          id: '1',
          role: 'user',
          content: 'I\'m building a blockchain-based supply chain tracking system',
          timestamp: new Date()
        },
        {
          id: '2',
          role: 'assistant',
          content: 'That sounds like a complex and valuable project! Can you tell me more about the specific features?',
          timestamp: new Date()
        },
        {
          id: '3',
          role: 'user',
          content: 'The system will track products from manufacturer to consumer using smart contracts, QR codes, and IoT sensors. It includes real-time monitoring, fraud detection, and compliance reporting. Target users are manufacturers, logistics companies, and retailers.',
          timestamp: new Date()
        }
      ]
    };
  }

  /**
   * Generate test captured data for different completeness levels
   */
  static generateTestCapturedData(): Record<string, CapturedData> {
    return {
      // Empty data
      empty: {
        projectName: '',
        projectDescription: '',
        coreFeatures: [],
        targetAudience: '',
        technicalRequirements: [],
        timeline: '',
        budget: '',
        successMetrics: []
      },

      // Partial data (current Factory Pulse state)
      partial: {
        projectName: 'Factory Pulse',
        projectDescription: 'SMEs in India',
        coreFeatures: ['ERP functionality'],
        targetAudience: 'SMEs in India',
        technicalRequirements: [],
        timeline: '',
        budget: '',
        successMetrics: []
      },

      // Complete data
      complete: {
        projectName: 'Smart Home Hub',
        projectDescription: 'AI-powered home automation system that learns user preferences and controls all smart devices',
        coreFeatures: [
          'Voice control',
          'Energy optimization',
          'Security monitoring',
          'Predictive maintenance',
          'Mobile app integration'
        ],
        targetAudience: 'Tech-savvy homeowners and property managers',
        technicalRequirements: [
          'Machine learning algorithms',
          'IoT device integration',
          'Cloud infrastructure',
          'Mobile app development',
          'Voice recognition technology'
        ],
        timeline: '6 months',
        budget: '$50,000 - $100,000',
        successMetrics: [
          'User adoption rate > 80%',
          'Energy savings > 20%',
          'Customer satisfaction > 4.5/5'
        ]
      },

      // Factory Pulse complete data
      factoryPulseComplete: {
        projectName: 'Factory Pulse',
        projectDescription: 'Ergonomic, economical and smart ERP system for SMEs in India',
        coreFeatures: [
          'ERP functionality',
          'Ergonomic design',
          'Cost-effective solution',
          'Smart automation',
          'Multi-agent AI system'
        ],
        targetAudience: 'SMEs in India',
        technicalRequirements: [
          'Multi-agent AI system',
          'Cloud-based architecture',
          'Mobile responsive design',
          'Integration APIs',
          'Real-time analytics'
        ],
        timeline: '12 months',
        budget: '$25,000 - $50,000',
        successMetrics: [
          'User adoption > 70%',
          'Cost reduction > 30%',
          'Process efficiency > 40%'
        ]
      }
    };
  }

  /**
   * Generate test input strings for pattern matching
   */
  static generateTestInputs(): Record<string, string[]> {
    return {
      projectNames: [
        'The name of my project is Factory Pulse',
        'I want to call it "Smart Analytics"',
        'My project is called DataFlow',
        'I\'d like to name it Project Alpha',
        'The system name is CloudSync'
      ],
      projectDescriptions: [
        'Factory pulse will be a Ergonomic, economical and smart ERP system for SMEs in India',
        'I want to create an AI-powered customer service chatbot',
        'It\'s a blockchain-based supply chain tracking system',
        'This will be a mobile app for fitness tracking with social features',
        'The project is a cloud-based project management tool for remote teams'
      ],
      features: [
        'Features include voice control, energy optimization, and security monitoring',
        'The system has real-time analytics, user management, and reporting capabilities',
        'Key features are: AI automation, data visualization, and API integration',
        'It includes machine learning, natural language processing, and predictive analytics',
        'Main functionalities: user authentication, data storage, and real-time notifications'
      ],
      targetAudience: [
        'Target audience is tech-savvy homeowners',
        'This is for small and medium businesses',
        'The system is designed for enterprise customers',
        'Target users are students and educators',
        'It\'s aimed at healthcare professionals and patients'
      ]
    };
  }

  /**
   * Generate expected extraction results for validation
   */
  static generateExpectedResults(): Record<string, Partial<CapturedData>> {
    return {
      factoryPulseName: {
        projectName: 'Factory Pulse'
      },
      factoryPulseDescription: {
        projectDescription: 'Ergonomic, economical and smart ERP system for SMEs in India',
        targetAudience: 'SMEs in India',
        coreFeatures: ['ERP functionality', 'Ergonomic design', 'Cost-effective solution', 'Smart automation']
      },
      smartHomeHub: {
        projectName: 'Smart Home Hub',
        projectDescription: 'AI-powered home automation system that learns user preferences and controls all smart devices',
        coreFeatures: ['Voice control', 'Energy optimization', 'Security monitoring', 'Predictive maintenance'],
        targetAudience: 'Tech-savvy homeowners and property managers'
      }
    };
  }
}


