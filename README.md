# Project

## Getting Started

### Prerequisites
- Node.js 18.x or higher
- npm or yarn
- PostgreSQL (optional - can use SQLite for development)

### Installation

1. Install dependencies:
```bash
npm install
```

2. Copy environment variables:
```bash
cp .env.example .env
```

3. Update `.env` with your configuration

### Development

Start the development server:
```bash
npm run dev
```

### Building

Build the project:
```bash
npm run build
```

### Production

Run in production:
```bash
npm start
```

### Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build TypeScript to JavaScript
- `npm start` - Run production build
- `npm run lint` - Run ESLint
- `npm run lint:fix` - Fix ESLint errors
- `npm run format` - Format code with Prettier
- `npm run type-check` - Check TypeScript types

## Project Structure

```
.
├── src/
│   ├── config/          # Configuration files
│   ├── controllers/     # Request handlers
│   ├── middleware/      # Express middleware
│   ├── models/          # Database models
│   ├── routes/          # API routes
│   ├── services/        # Business logic
│   ├── utils/           # Utility functions
│   └── index.ts         # Application entry point
├── dist/                # Compiled JavaScript (generated)
└── package.json
```

## External Services

The application supports external services with automatic fallback:
- **S3 Storage**: Falls back to local filesystem
- **Stripe Payments**: Falls back to mock transactions
- **Email Service**: Falls back to HTML file storage
- **Elasticsearch**: Falls back to in-memory search
- **Message Queue**: Falls back to file-based queue

Configure environment variables for production use, or use fallback modes in development.

## License

MIT
