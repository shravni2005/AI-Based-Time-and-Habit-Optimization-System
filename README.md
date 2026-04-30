# HabitAI - Habit Optimization System

A full-stack habit tracking and optimization application powered by Gemini 3 Flash AI.

## Prerequisites

- **Node.js**: Version 18 or higher.
- **AWS Account**: Access to DynamoDB and S3.
- **Google AI Studio API Key**: For Gemini 3 Flash.

## Setup Instructions

1. **Clone/Download the project**:
   - Extract the ZIP file or clone the repository to your local machine.

2. **Install Dependencies**:
   ```bash
   npm install
   ```

3. **Configure Environment Variables**:
   - Copy `.env.example` to a new file named `.env`:
     ```bash
     cp .env.example .env
     ```
   - Open the `.env` file and fill in your credentials:
     - `AWS_ACCESS_KEY_ID`: Your AWS access key.
     - `AWS_SECRET_ACCESS_KEY`: Your AWS secret key.
     - `AWS_REGION`: Your AWS region (e.g., `us-east-1`).
     - `AWS_S3_BUCKET`: The name of your S3 bucket for avatar uploads.
     - `AWS_DYNAMODB_TABLE`: The name of your main table (e.g., `Habits`).
     - `AWS_USERS_TABLE`: The name of your users table (e.g., `Users`).
     - `AWS_HABITS_LIST_TABLE`: The name of your habits list table (e.g., `HabitsList`).
     - `JWT_SECRET`: A random string for securing user sessions.
     - `GEMINI_API_KEY`: Your Gemini API key from [Google AI Studio](https://aistudio.google.com/).

4. **Run the Development Server**:
   ```bash
   npm run dev
   ```
   - The application will be available at `http://localhost:3000`.

## Project Structure

- `server.ts`: The Express backend with Vite middleware for the frontend.
- `src/`: React frontend source code.
- `src/App.tsx`: Main application entry point and routing.
- `src/pages/`: Individual page components (Dashboard, Profile, etc.).
- `src/components/`: Reusable UI components.

## Deployment

To build the project for production:
```bash
npm run build
npm start
```

## Troubleshooting

- **AWS Permissions**: Ensure your AWS user has `AmazonDynamoDBFullAccess` and `AmazonS3FullAccess` (or equivalent scoped permissions).
- **CORS Errors**: The server is configured to handle CORS, but ensure your `App URL` is correctly set if deploying to a different environment.
- **Port 3000**: If port 3000 is already in use, you can change the `PORT` constant in `server.ts`.
