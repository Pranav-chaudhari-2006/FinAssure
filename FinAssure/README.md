# FinAssure - Financial Assurance Platform

## Project Structure (Updated)

This project has been restructured for clarity and modularity.

```
FinAssure/
├── frontend/           # The frontend React application
│   ├── src/            # Source code
│   ├── public/         # Public assets
│   ├── package.json    # Frontend dependencies and scripts
│   └── ...
├── backend/            # Backend scripts and logic
├── database/           # Database related files
│   ├── schema/         # Schema definitions (CREATE TABLE etc.)
│   ├── migrations/     # Database migration scripts
│   └── seeds/          # Seed data
├── sql/                # SQL procedures and fixes
├── supabase/           # Supabase configurations
├── docs/               # Project documentation
│   ├── implementation/ # Implementation guides
│   ├── reports/        # Status reports and fix logs
│   ├── design/         # Design documents
│   └── api/            # API documentation
├── config/             # Shared or backend configuration
├── archive/            # Archived/unused files
└── README.md           # This file
```

## How to Run the Frontend

The React application is now located in the `frontend/` directory.

To start the development server:
```bash
cd frontend
npm start
```

To build for production:
```bash
cd frontend
npm run build
```

To run tests:
```bash
cd frontend
npm test
```

## Original Readme Content

This project was bootstrapped with [Create React App](https://github.com/facebook/create-react-app).
(Refer to standard CRA documentation for more details)

## AI Neural Advisor: Answer Verification & Academic Standards

The FinAssure Finance Chatbot includes a dedicated **Answer Verification Module** designed for students and professionals. It follows strict academic criteria to ensure users are exam-ready.

### Verification Criteria:
1.  **Factual Accuracy & Completeness**: Answers are cross-referenced with institutional standards. For example, explanations of CSR (Corporate Social Responsibility) MUST include specific details like "average net profit of the last three financial years."
2.  **Structural Integrity**: The chatbot enforces an exam-ready structure:
    *   **Definition**: Clear and technical introduction.
    *   **Law/Logic**: Reference to specific sections, laws, or financial principles.
    *   **Benefits/Impact**: Analysis of the topic.
    *   **Conclusion**: Summary and final recommendation.
3.  **Formatting & Clarity**: Automatic rejection of low-quality submissions (e.g., ALL CAPS text, excessive repetition, or duplicate content).
4.  **Academic Perfect vs. Conceptual Correct**: The advisor distinguishes between a "general understanding" and "academically perfect" answers, providing scoring tips to help users improve their grades.
5.  **Grammar & Presentation**: Minor errors are flagged to ensure professional-grade output.

### How Suggestions are Generated:
The AI analyzes the input against a high-frequency institutional knowledge base. If an answer is missing critical components, the AI provides specific "Correction Guidance" rather than just a pass/fail confirmation.
