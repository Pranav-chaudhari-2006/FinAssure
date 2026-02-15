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
