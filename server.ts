import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand, ScanCommand, GetCommand, QueryCommand, DeleteCommand } from "@aws-sdk/lib-dynamodb";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import multer from "multer";

console.log(`[SYSTEM] server.ts loaded at ${new Date().toISOString()}`);

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const JWT_SECRET = process.env.JWT_SECRET || "7f8e9a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f";
const USERS_TABLE = process.env.AWS_USERS_TABLE || "Users";
const HABITS_TABLE = process.env.AWS_DYNAMODB_TABLE || "Habits"; // Daily Logs
const HABITS_LIST_TABLE = process.env.AWS_HABITS_LIST_TABLE || "HabitsList"; // Habits to track

const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Debug logger - very first middleware
  app.use((req, res, next) => {
    console.log(`[SERVER] ${new Date().toISOString()} - ${req.method} ${req.url}`);
    next();
  });

  app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  }));
  app.use(express.json());
  
  // AWS Clients
  const s3Client = new S3Client({
    region: process.env.AWS_REGION || "us-east-1",
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID || "",
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "",
    },
  });

  const ddbClient = new DynamoDBClient({
    region: process.env.AWS_REGION || "us-east-1",
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID || "",
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "",
    },
  });

  const docClient = DynamoDBDocumentClient.from(ddbClient);

  // Middleware: Verify JWT
  const authenticateToken = (req: any, res: any, next: any) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    console.log(`[AUTH] Authenticating request to ${req.url}. Token present: ${!!token}`);

    if (!token || token === 'null' || token === 'undefined') {
      console.warn(`[AUTH] Unauthorized access attempt to ${req.url}: No valid token provided`);
      return res.status(401).json({ error: "Unauthorized: No valid token provided" });
    }

    jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
      if (err) {
        console.error(`[AUTH] Forbidden access attempt to ${req.url}: Invalid token`, err.message);
        return res.status(403).json({ error: "Forbidden: Invalid or expired token" });
      }
      req.user = user;
      console.log(`[AUTH] Authenticated user: ${user.username} for ${req.url}`);
      next();
    });
  };

  // API Routes
  
  // 1. Auth Routes
  app.post("/api/auth/register", async (req, res) => {
    try {
      const { username, password } = req.body;
      if (!username || !password) return res.status(400).json({ error: "Username and password required" });

      const hashedPassword = await bcrypt.hash(password, 10);
      
      const command = new PutCommand({
        TableName: USERS_TABLE,
        Item: {
          id: `user_${username}`,
          type: "user",
          username,
          password: hashedPassword,
          createdAt: new Date().toISOString(),
          goals: {
            sleepHours: 8,
            waterIntake: 8,
            exerciseMinutes: 30,
            focusHours: 4,
            readingMinutes: 20,
            meditationMinutes: 10
          }
        },
        ConditionExpression: "attribute_not_exists(id)",
      });

      await docClient.send(command);
      res.json({ message: "User registered successfully" });
    } catch (error: any) {
      if (error.name === "ConditionalCheckFailedException") {
        return res.status(400).json({ error: "Username already exists" });
      }
      console.error("Registration Error:", error);
      res.status(500).json({ error: "Failed to register user" });
    }
  });

  app.get("/api/goals", authenticateToken, async (req: any, res) => {
    try {
      let item = null;
      const newKey = await docClient.send(new GetCommand({ TableName: USERS_TABLE, Key: { id: `user_${req.user.username}` } }));
      if (newKey.Item) item = newKey.Item;
      else {
        const oldKey = await docClient.send(new GetCommand({ TableName: USERS_TABLE, Key: { id: req.user.username } }));
        if (oldKey.Item) item = oldKey.Item;
      }
      res.json({
        goals: item?.goals || { sleepHours: 8, waterIntake: 8, exerciseMinutes: 30, focusHours: 4, readingMinutes: 20, meditationMinutes: 10 },
        avatarUrl: item?.avatarUrl || null
      });
    } catch (error) {
      console.error("Fetch Profile Error:", error);
      res.status(500).json({ error: "Failed to fetch profile" });
    }
  });

  app.put("/api/goals", authenticateToken, async (req: any, res) => {
    try {
      const { goals, avatarUrl } = req.body;
      let user = null;
      const newKey = await docClient.send(new GetCommand({ TableName: USERS_TABLE, Key: { id: `user_${req.user.username}` } }));
      if (newKey.Item) user = newKey.Item;
      else {
        const oldKey = await docClient.send(new GetCommand({ TableName: USERS_TABLE, Key: { id: req.user.username } }));
        if (oldKey.Item) user = oldKey.Item;
      }
      if (!user) return res.status(404).json({ error: "User not found" });
      await docClient.send(new PutCommand({
        TableName: USERS_TABLE,
        Item: { ...user, goals: goals || user.goals, avatarUrl: avatarUrl !== undefined ? avatarUrl : user.avatarUrl, updatedAt: new Date().toISOString() },
      }));
      res.json({ message: "Profile updated successfully" });
    } catch (error) {
      console.error("Update Profile Error:", error);
      res.status(500).json({ error: "Failed to update profile" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      if (!username || !password) return res.status(400).json({ error: "Username and password required" });

      // Try new prefixed id first, fallback to old format
      let user = null;
      const newKey = await docClient.send(new GetCommand({ TableName: USERS_TABLE, Key: { id: `user_${username}` } }));
      if (newKey.Item) {
        user = newKey.Item;
      } else {
        const oldKey = await docClient.send(new GetCommand({ TableName: USERS_TABLE, Key: { id: username } }));
        if (oldKey.Item) user = oldKey.Item;
      }

      if (!user || !(await bcrypt.compare(password, user.password))) {
        return res.status(401).json({ error: "Invalid username or password" });
      }

      const token = jwt.sign({ username: user.username }, JWT_SECRET, { expiresIn: "24h" });
      res.json({ token, username: user.username });
    } catch (error: any) {
      console.error("Login Error:", error);
      res.status(500).json({ error: "Failed to login" });
    }
  });

  // 2. Health Check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", message: "HabitAI Backend is running" });
  });

  // 3. DynamoDB: Daily Logs (Protected)
  app.get("/api/habits", authenticateToken, async (req: any, res) => {
    try {
      const command = new ScanCommand({
        TableName: HABITS_TABLE,
        FilterExpression: "username = :username AND #t = :type",
        ExpressionAttributeNames: { "#t": "type" },
        ExpressionAttributeValues: {
          ":username": req.user.username,
          ":type": "log",
        },
      });
      const response = await docClient.send(command);
      res.json(response.Items || []);
    } catch (error) {
      console.error("DynamoDB Scan Error:", error);
      res.status(500).json({ error: "Failed to fetch habits" });
    }
  });

  app.post("/api/habits", authenticateToken, async (req: any, res) => {
    try {
      const habit = req.body;
      const command = new PutCommand({
        TableName: HABITS_TABLE,
        Item: {
          id: `log_${Date.now()}`,
          type: "log",
          username: req.user.username,
          ...habit,
          createdAt: new Date().toISOString(),
        },
      });
      await docClient.send(command);
      res.json({ message: "Habit saved successfully" });
    } catch (error) {
      console.error("DynamoDB Put Error:", error);
      res.status(500).json({ error: "Failed to save habit" });
    }
  });

  // 4. DynamoDB: Habits List (CRUD)
  app.get("/api/habits-list", authenticateToken, async (req: any, res) => {
    try {
      const command = new ScanCommand({
        TableName: HABITS_LIST_TABLE,
        FilterExpression: "username = :username AND #t = :type",
        ExpressionAttributeNames: { "#t": "type" },
        ExpressionAttributeValues: {
          ":username": req.user.username,
          ":type": "habit",
        },
      });
      const response = await docClient.send(command);
      res.json(response.Items || []);
    } catch (error) {
      console.error("DynamoDB HabitsList Scan Error:", error);
      res.status(500).json({ error: "Failed to fetch habits list" });
    }
  });

  app.post("/api/habits-list", authenticateToken, async (req: any, res) => {
    try {
      const habit = req.body;
      const command = new PutCommand({
        TableName: HABITS_LIST_TABLE,
        Item: {
          id: `habit_${Date.now()}`,
          type: "habit",
          username: req.user.username,
          title: habit.title,
          frequency: habit.frequency || 'daily',
          category: habit.category || 'other',
          isCompleted: false,
          streak: 0,
          createdAt: new Date().toISOString(),
        },
      });
      await docClient.send(command);
      res.json({ message: "Habit created successfully" });
    } catch (error) {
      console.error("DynamoDB HabitsList Put Error:", error);
      res.status(500).json({ error: "Failed to create habit" });
    }
  });

  app.patch("/api/habits-list/:id/toggle", authenticateToken, async (req: any, res) => {
    try {
      const { id } = req.params;
      const { isCompleted } = req.body;
      
      // Get current habit to update streak
      const getCommand = new GetCommand({
        TableName: HABITS_LIST_TABLE,
        Key: { id }
      });
      const habitResponse = await docClient.send(getCommand);
      const habit = habitResponse.Item;
      
      if (!habit || habit.username !== req.user.username) {
        return res.status(404).json({ error: "Habit not found" });
      }

      const newStreak = isCompleted ? (habit.streak || 0) + 1 : Math.max(0, (habit.streak || 0) - 1);

      const updateCommand = new PutCommand({
        TableName: HABITS_LIST_TABLE,
        Item: {
          ...habit,
          isCompleted,
          streak: newStreak,
          updatedAt: new Date().toISOString(),
        },
      });
      await docClient.send(updateCommand);
      res.json({ message: "Habit updated successfully", streak: newStreak });
    } catch (error) {
      console.error("DynamoDB HabitsList Update Error:", error);
      res.status(500).json({ error: "Failed to update habit" });
    }
  });

  app.delete("/api/habits-list/:id", authenticateToken, async (req: any, res) => {
    try {
      const { id } = req.params;
      
      // Verify ownership first
      const getCommand = new GetCommand({
        TableName: HABITS_LIST_TABLE,
        Key: { id }
      });
      const habitResponse = await docClient.send(getCommand);
      const habit = habitResponse.Item;

      if (!habit || habit.username !== req.user.username) {
        return res.status(404).json({ error: "Habit not found or unauthorized" });
      }

      const deleteCommand = new DeleteCommand({
        TableName: HABITS_LIST_TABLE,
        Key: { id }
      });
      await docClient.send(deleteCommand);
      res.json({ message: "Habit deleted successfully" });
    } catch (error) {
      console.error("DynamoDB Delete Error:", error);
      res.status(500).json({ error: "Failed to delete habit" });
    }
  });

  // 5. S3: Server-side Upload Proxy (Avoids CORS issues)
  app.post("/api/upload", authenticateToken, (req, res, next) => {
    console.log(`[UPLOAD] Starting multer processing for ${req.url}`);
    upload.single("file")(req, res, (err) => {
      if (err) {
        console.error("[UPLOAD] Multer error:", err);
        return res.status(400).json({ 
          error: "File upload error", 
          details: err.message 
        });
      }
      console.log("[UPLOAD] Multer processed successfully. File:", req.file?.originalname);
      next();
    });
  }, async (req: any, res) => {
    try {
      if (!req.file) {
        console.warn("[UPLOAD] No file in request after multer");
        return res.status(400).json({ error: "No file uploaded" });
      }

      const bucketName = process.env.AWS_S3_BUCKET || "habit-ai-assets";
      const key = `uploads/${Date.now()}-${req.file.originalname}`;
      
      const command = new PutObjectCommand({
        Bucket: bucketName,
        Key: key,
        Body: req.file.buffer,
        ContentType: req.file.mimetype,
      });

      await s3Client.send(command);
      
      // Return a proxy URL instead of a direct S3 URL to handle private buckets
      const proxyUrl = `/api/avatar/${encodeURIComponent(key)}`;
      
      res.json({ url: proxyUrl });
    } catch (error) {
      console.error("S3 Upload Error:", error);
      res.status(500).json({ error: "Failed to upload to S3" });
    }
  });

  // 6. S3: Image Proxy Route (Handles private buckets)
  app.get("/api/avatar/:key", async (req, res) => {
    try {
      const key = decodeURIComponent(req.params.key);
      const bucketName = process.env.AWS_S3_BUCKET || "habit-ai-assets";
      
      const { GetObjectCommand } = await import("@aws-sdk/client-s3");
      const command = new GetObjectCommand({
        Bucket: bucketName,
        Key: key,
      });

      const response = await s3Client.send(command);
      
      if (response.ContentType) {
        res.setHeader("Content-Type", response.ContentType);
      }
      
      // Stream the body to the response
      const body = response.Body as any;
      body.pipe(res);
    } catch (error) {
      console.error("S3 Proxy Error:", error);
      res.status(404).send("Image not found");
    }
  });

  // 5. S3: Presigned URL for Uploads (Legacy/Alternative)
  app.get("/api/upload/url", authenticateToken, async (req, res) => {
    try {
      const fileName = req.query.fileName as string;
      const fileType = req.query.fileType as string;
      
      if (!fileName || !fileType) {
        return res.status(400).json({ error: "fileName and fileType are required" });
      }

      const command = new PutObjectCommand({
        Bucket: process.env.AWS_S3_BUCKET || "habit-ai-assets",
        Key: `uploads/${Date.now()}-${fileName}`,
        ContentType: fileType,
      });

      const url = await getSignedUrl(s3Client, command, { expiresIn: 3600 });
      res.json({ url });
    } catch (error) {
      console.error("S3 Presigned URL Error:", error);
      res.status(500).json({ error: "Failed to generate upload URL" });
    }
  });

  // Catch-all for non-existent API routes
  app.all("/api/*", (req, res) => {
    console.warn(`API route not found: ${req.method} ${req.url}`);
    res.status(404).json({ error: `API route not found: ${req.method} ${req.url}` });
  });

  // Error handler to ensure all errors return JSON
  app.use((err: any, req: any, res: any, next: any) => {
    console.error("Global Server Error:", err);
    
    // Handle Multer errors specifically
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: "File too large. Maximum size is 5MB." });
    }
    
    res.status(err.status || 500).json({ 
      error: err.message || "Internal Server Error",
      details: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
