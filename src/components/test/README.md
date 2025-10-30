# Q&A Bootstrap Test Suite

This test suite provides comprehensive testing for the Q&A bootstrap process, allowing you to easily identify and debug issues.

## Features

- **Complete Process Testing**: Tests the entire Q&A bootstrap flow from session creation to blueprint generation
- **Multiple Scenarios**: Test different types of project inputs and conversation patterns
- **Real-time Logging**: See detailed logs of what's happening during tests
- **Error Capture**: Easily copy test results and errors for debugging
- **Visual Feedback**: Clear indication of which steps pass or fail

## How to Use

1. **Access the Test Modal**:
   - Look for the "Test Q&A" button in the app header (only visible in development mode)
   - Click the button to open the test modal

2. **Select a Test Scenario**:
   - **Factory Pulse ERP**: Tests the current failing scenario
   - **Complete Project Description**: Tests with a full project description
   - **Minimal Input**: Tests with minimal user input
   - **Technical Project**: Tests with complex technical project details

3. **Run the Test**:
   - Click "Start Test" to begin the comprehensive test suite
   - Watch the real-time progress as each step completes
   - View detailed logs by clicking "Show Logs"

4. **Analyze Results**:
   - Green checkmarks indicate successful steps
   - Red X marks indicate failed steps
   - Click "Copy Results" to copy all test data for debugging

## Test Steps

The test suite runs through these steps:

1. **Create Q&A Session**: Initialize a new bootstrap session
2. **Test Function Calling**: Test Gemini function calling with sample input
3. **Test Pattern Matching**: Test fallback pattern matching extraction
4. **Test Completeness Assessment**: Test data completeness calculation
5. **Test Conversation Flow**: Simulate complete conversation with multiple messages
6. **Test Blueprint Generation**: Generate project blueprint from captured data
7. **Test Project Creation**: Test creating actual project from blueprint

## Debugging

When you encounter issues:

1. **Run the Test**: Use the Factory Pulse scenario to reproduce the current issue
2. **Copy Results**: Click "Copy Results" to get all test data
3. **Share with Developer**: Paste the results to help identify the exact problem
4. **Check Logs**: Use "Show Logs" to see detailed execution information

## Test Data

The test suite includes predefined test data for different scenarios:

- **Conversation Messages**: Realistic user-assistant conversations
- **Captured Data**: Different completeness levels of project data
- **Input Strings**: Various patterns for testing extraction
- **Expected Results**: Validation data for checking correctness

## Files

- `QnABootstrapTestModal.tsx`: Main test modal component
- `TestDataGenerator.ts`: Test data and scenario generator
- `README.md`: This documentation

## Integration

The test modal is integrated into the main app header and only appears in development mode. It provides a safe way to test the Q&A bootstrap process without affecting production data.


