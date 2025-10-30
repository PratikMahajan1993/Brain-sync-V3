# RAG System Test Queries

This document contains test queries for validating the OptiFact AI ERP RAG (Retrieval-Augmented Generation) system. These queries are designed to test various aspects of retrieval accuracy, semantic understanding, and response quality.

## Knowledge Base Overview

The knowledge base contains 5 knowledge files (45 chunks total):
1. **Ergonomic UI/UX Design System & Principles** (12 chunks)
2. **AI/ML Model Specification: [Model Name]** (9 chunks)
3. **Feature Epic: [Feature Name]** (9 chunks) - Focus: AI-Powered Predictive Maintenance
4. **AI-ERP System Architecture Blueprint** (8 chunks)
5. **Manufacturing Process Deep Dive: [Process Name]** (7 chunks) - Focus: CNC Machining and Quality Control

---

## 1. Direct Retrieval Queries

These should find specific facts mentioned explicitly in the documents.

### UI/UX Related
- "What are the key pain points in CNC machining workflows?"
- "What are the core principles of the UI/UX design system?"
- "What are the Principle of Minimal Cognitive Load guidelines?"
- "What accessibility standards does the design system follow?"

### System Overview
- "What is the primary goal of the OptiFact AI ERP system?"
- "What technology stack is used for the backend?"
- "What database does the system use for transactional data?"

### User Personas
- "What are the different user personas for the Predictive Maintenance feature?"
- "Who is Maria, the Maintenance Manager, and what are her goals?"
- "Describe the Machine Operator persona (Carlos)."

---

## 2. Technical & Architecture Queries

These test retrieval of technical details and system design information.

### Architecture & Infrastructure
- "Explain the microservices architecture of the OptiFact ERP system."
- "What technology stack is selected for the OptiFact AI ERP?"
- "How does the system handle service communication between microservices?"
- "What is the role of the API Gateway in the system architecture?"
- "What are the core data entities in the system?"

### Data Management
- "How does the system handle data ingestion from factory floor equipment?"
- "What data storage solutions are used for transactional vs. analytical data?"
- "Explain the data acquisition and preprocessing strategy."
- "What data pipeline tools are mentioned for streaming data?"

### AI/ML Implementation
- "What is the proposed model architecture for predictive maintenance?"
- "What are the different AI model types used in the system?"
- "Explain the AI/ML model development process."
- "What API endpoint structure is used for AI predictions?"
- "What are the key performance indicators for AI models?"

---

## 3. UI/UX Design & User Experience

### Design Principles
- "What are the core principles of the UI/UX design system?"
- "How should the interface minimize cognitive load?"
- "What is the Principle of Task-Oriented Workflow?"
- "Explain the component library and atomic design approach."

### User Interaction
- "How should AI recommendations be presented to users?"
- "What are the best practices for data entry in the ERP system?"
- "How should progressive disclosure be implemented?"
- "What are the guidelines for AI-enhanced user experience?"
- "How should the system present suggestion cards?"

### Visual Design
- "What typography standards are specified for the system?"
- "What iconography guidelines are provided?"
- "Explain the color scheme and accessibility considerations."

---

## 4. Cross-Document Reasoning Queries

These require connecting information across multiple knowledge files.

### System Integration
- "How does the system architecture support the Predictive Maintenance feature?"
- "How should the UI/UX design principles be applied to display AI predictions?"
- "What data is needed to train the predictive maintenance AI model, and where does it come from?"
- "How do the manufacturing process workflows integrate with the system architecture?"

### Workflow Understanding
- "Describe how CNC machining workflows connect to the ERP system."
- "How does the AI processing pipeline interact with the UI components?"
- "What is the data flow from sensors to user dashboards?"
- "How do data requirements influence the architecture design?"

---

## 5. AI/ML Operations & MLOps

### Model Lifecycle
- "Explain the MLOps lifecycle for the predictive maintenance model."
- "What evaluation metrics are used to measure model performance?"
- "What is the baseline model used for comparison?"
- "How is model performance validated in production?"

### Model Specification
- "What is the proposed model architecture and why is it chosen?"
- "What data requirements are needed for model training?"
- "How is the model exposed as a microservice?"
- "What is the API structure for AI model services?"
- "What are the request and response formats for predictions?"

### Training & Evaluation
- "What is the training strategy for the AI models?"
- "What evaluation metrics will be used?"
- "How will the model's performance be compared to baseline?"
- "What are the key performance indicators for the AI models?"

---

## 6. Business Value & Implementation

### Feature Details
- "What are the success metrics and ROI for the Predictive Maintenance feature?"
- "What are the key personas and their goals for the Predictive Maintenance module?"
- "What are the acceptance criteria for the Predictive Maintenance feature?"
- "What is the technical foundation of the Predictive Maintenance feature?"

### Use Cases
- "What AI use cases are planned for initial implementation?"
- "How does the system address CNC machining workflow challenges?"
- "What are the key pain points the system aims to solve?"
- "How does predictive maintenance generate ROI?"

### Requirements
- "What data ecosystem integrations are required for the ERP?"
- "What are the functional requirements for the ERP modules?"
- "What are the non-functional acceptance criteria?"
- "What data sources are needed for the AI models?"

---

## 7. Complex Multi-Step Reasoning

These require synthesizing information from multiple sections.

### User Journey
- "Describe how a user would discover and act on an AI-generated maintenance recommendation."
- "Walk through the complete workflow from sensor data collection to actionable insight."
- "How would Maria use the system to optimize her maintenance budget?"
- "Explain how a machine operator would interact with predictive alerts."

### Data Flow
- "What data flows from the factory floor sensors to the AI model, and how is it processed?"
- "Describe the complete data journey from factory sensors to user dashboard."
- "How is real-time data integrated with the predictive models?"
- "How does streaming data connect to the analytical database?"

### System Integration
- "Explain how the AI enhancements fit into the overall user experience."
- "How does the system integrate AI insights with traditional ERP workflows?"
- "How does the system optimize resource allocation in manufacturing?"
- "Describe how the microservices architecture enables AI capabilities."

---

## 8. Edge Cases & Error Handling

### Data Quality
- "What happens when sensor data is incomplete or missing?"
- "How does the system handle data validation issues?"
- "What are the reliability and performance requirements for real-time AI predictions?"
- "How does the system ensure data quality for AI model training?"

### System Robustness
- "How does the system handle data from different types of manufacturing equipment?"
- "How should the system present contradictory AI recommendations to users?"
- "What happens if the AI model fails or returns an error?"
- "How does the system handle network interruptions in data ingestion?"

### User Experience
- "What happens if AI recommendations are incorrect or misleading?"
- "How should users provide feedback on AI suggestions?"
- "How does the system handle users who disagree with AI recommendations?"
- "What are the fallback mechanisms if AI services are unavailable?"

---

## 9. Comparative & Analytical Queries

### Role Comparison
- "Compare the roles of Maria (Maintenance Manager) and Carlos (Machine Operator) in using the Predictive Maintenance feature."
- "How do the information needs differ between maintenance managers and operators?"
- "What are the different interfaces required for different user personas?"

### Technical Comparison
- "What are the differences between the baseline and AI-enhanced approaches to maintenance scheduling?"
- "Compare the data requirements for different AI use cases."
- "How do different AI models integrate into the system architecture?"

---

## 10. Open-Ended & Exploratory Queries

### Business Insights
- "What are the main opportunities for AI in manufacturing workflows?"
- "How can predictive maintenance transform manufacturing operations?"
- "What is the overall vision for the OptiFact AI ERP?"
- "How does the system differentiate from traditional ERPs?"

### Strategy & Planning
- "What are the next steps for implementing the OptiFact AI ERP?"
- "How should the project be managed to ensure successful delivery?"
- "What are the critical success factors for the project?"
- "What challenges might arise during implementation?"

### Design Philosophy
- "How should the system balance predictive insights with user control and decision-making?"
- "What is the design philosophy behind the ergonomic UI/UX system?"
- "How should the system build trust with users regarding AI recommendations?"
- "Explain the relationship between AI capabilities and user empowerment."

---

## Testing Strategy Recommendations

### Query Variation
- **Different Specificity Levels**: Test with broad questions, very specific questions, multi-document questions, and narrow single-document questions
- **Question Types**: Include fact-based questions, conceptual questions, how-to questions, and comparative questions
- **Complexity**: Start with simple queries and progress to complex multi-step reasoning

### Semantic Understanding
- Test understanding of synonyms and related terms
- Test context awareness across multiple chunks
- Verify the system can handle paraphrased questions
- Test that retrieved chunks are semantically relevant

### Retrieval Quality Tests
- Verify that retrieved chunks actually contain the answer
- Test that irrelevant chunks are not retrieved
- Check that multiple relevant chunks are retrieved when needed
- Ensure chunk ordering by relevance

### Response Generation Tests
- Verify responses cite relevant source chunks
- Test that responses don't hallucinate information
- Ensure responses are coherent and well-structured
- Check that responses stay within the scope of available information

### Edge Cases
- Test with queries that have no answer in the knowledge base
- Test with ambiguous queries
- Test with contradictory information
- Test with out-of-scope questions

### Negative Testing
- Test queries that should NOT retrieve certain chunks
- Verify the system handles "I don't know" appropriately
- Test that the system doesn't over-confidently answer unanswerable questions

---

## Notes for Testing

1. **Expected Coverage**: All queries should find relevant chunks from the knowledge base
2. **Response Quality**: Generated responses should be accurate, relevant, and properly cite source material
3. **Chunk Relevance**: Retrieved chunks should be semantically relevant to the query
4. **Cross-Reference**: Complex queries should leverage multiple chunks when appropriate
5. **Hallucination Check**: System should not invent information not present in the knowledge base

---

## Query Classification System

Each query can be classified by:
- **Difficulty**: Easy, Medium, Hard
- **Document Scope**: Single document, Multiple documents, All documents
- **Query Type**: Factual, Conceptual, Analytical, Comparative, Procedural
- **Expected Chunk Count**: 1-2 chunks, 3-5 chunks, 5+ chunks

---

## Usage Instructions

1. **Batch Testing**: Run groups of queries from the same category to test specific RAG capabilities
2. **Progressive Testing**: Start with direct retrieval queries, then move to complex reasoning
3. **Regression Testing**: Re-run these queries after system updates to ensure consistent performance
4. **Performance Monitoring**: Track retrieval accuracy, response quality, and response time for each query
5. **Documentation**: Log results for each query to identify areas needing improvement

---

*Generated: 2025-01-28*
*Knowledge Base: OptiFact AI ERP Documentation*
*Total Knowledge Files: 5*
*Total Chunks: 45*

