import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import multer from "multer";
import fs from "fs";

const app = express();
const PORT = 3000;
const dbFile = "data/drivesure.db";

// Ensure data and uploads directory exists
if (!fs.existsSync("data")) {
  fs.mkdirSync("data");
}
if (!fs.existsSync("uploads")) {
  fs.mkdirSync("uploads");
}

// Multer Config
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

// Initialize Database
const db = new Database(dbFile);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

// Database Schema
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE,
    password TEXT,
    role TEXT CHECK(role IN ('user', 'company', 'insurer')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS cars (
    id TEXT PRIMARY KEY,
    name TEXT,
    price INTEGER,
    description TEXT,
    image_url TEXT,
    owner_id TEXT,
    buyer_id TEXT,
    status TEXT CHECK(status IN ('available', 'sold', 'requested_insurance', 'pending_purchase')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(owner_id) REFERENCES users(id),
    FOREIGN KEY(buyer_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS car_images (
    id TEXT PRIMARY KEY,
    car_id TEXT,
    image_url TEXT,
    FOREIGN KEY(car_id) REFERENCES cars(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY,
    car_id TEXT,
    buyer_id TEXT,
    seller_id TEXT,
    amount INTEGER,
    purchase_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(car_id) REFERENCES cars(id),
    FOREIGN KEY(buyer_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS insurance_claims (
    id TEXT PRIMARY KEY,
    car_id TEXT,
    user_id TEXT,
    insurer_id TEXT,
    status TEXT CHECK(status IN ('pending', 'approved', 'rejected')),
    score INTEGER,
    claim_amount INTEGER,
    reasoning TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(car_id) REFERENCES cars(id),
    FOREIGN KEY(user_id) REFERENCES users(id)
  );
`);

// --- Migrations ---
try {
  // Recovery: If previous migration crashed after RENAME but before CREATE/DROP
  const backupExists = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='cars_migration_backup'").get();
  const carsExists = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='cars'").get();
  
  if (backupExists && !carsExists) {
    console.log("Migration Recovery: 'cars_migration_backup' found but 'cars' missing. Finalizing rebuild...");
    db.exec(`
      CREATE TABLE cars (
        id TEXT PRIMARY KEY,
        name TEXT,
        price INTEGER,
        description TEXT,
        image_url TEXT,
        owner_id TEXT,
        buyer_id TEXT,
        status TEXT CHECK(status IN ('available', 'sold', 'requested_insurance', 'pending_purchase')),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(owner_id) REFERENCES users(id),
        FOREIGN KEY(buyer_id) REFERENCES users(id)
      )
    `);
    const columnsInfo = db.prepare("PRAGMA table_info(cars_migration_backup)").all() as any[];
    const backupCols = columnsInfo.map(c => c.name);
    const coreCols = ["id", "name", "price", "description", "image_url", "owner_id", "status", "created_at"];
    if (backupCols.includes("buyer_id")) coreCols.push("buyer_id");
    const cols = coreCols.join(",");
    db.exec(`INSERT INTO cars (${cols}) SELECT ${cols} FROM cars_migration_backup`);
    db.exec("DROP TABLE cars_migration_backup");
  }

  const tableInfo = db.prepare("SELECT sql FROM sqlite_master WHERE name='cars'").get() as any;
  if (tableInfo) {
    const currentSql = tableInfo.sql as string;
    
    // Specifically check for 'pending_purchase' in the status check constraint
    // We check the SQL directly to see if the status list is updated
    if (!currentSql.includes("'pending_purchase'")) {
      console.log("Migration: 'cars' table status constraint is outdated. Updating...");
      
      try {
        db.pragma("foreign_keys = OFF");
        db.transaction(() => {
          // 1. Ensure no existing backup table interferes
          db.exec("DROP TABLE IF EXISTS cars_migration_backup");
          
          // 2. Rename the current table to a unique backup name
          db.exec("ALTER TABLE cars RENAME TO cars_migration_backup");
          
          // 3. Create the new table with the DESIRED schema (including pending_purchase)
          db.exec(`
            CREATE TABLE cars (
              id TEXT PRIMARY KEY,
              name TEXT,
              price INTEGER,
              description TEXT,
              image_url TEXT,
              owner_id TEXT,
              buyer_id TEXT,
              status TEXT CHECK(status IN ('available', 'sold', 'requested_insurance', 'pending_purchase')),
              created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
              FOREIGN KEY(owner_id) REFERENCES users(id),
              FOREIGN KEY(buyer_id) REFERENCES users(id)
            )
          `);
  
          // 4. Copy data from backup to the new table
          const columnsInfo = db.prepare("PRAGMA table_info(cars_migration_backup)").all() as any[];
          const backupCols = columnsInfo.map(c => c.name);
          
          const coreCols = ["id", "name", "price", "description", "image_url", "owner_id", "status", "created_at"];
          const transferCols = [...coreCols];
          
          // Include buyer_id if it exists in the old table
          if (backupCols.includes("buyer_id")) {
            transferCols.push("buyer_id");
          }
          
          const colList = transferCols.join(", ");
          db.exec(`INSERT INTO cars (${colList}) SELECT ${colList} FROM cars_migration_backup`);
          
          // 5. Clean up
          db.exec("DROP TABLE cars_migration_backup");
          console.log("Migration successful: 'cars' table now supports 'pending_purchase' status.");
        })();
      } catch (err) {
        console.error("Migration failed inside transaction:", err);
        throw err;
      } finally {
        db.pragma("foreign_keys = ON");
      }
    } else {
      console.log("Migration Check: 'cars' table already has 'pending_purchase' status support.");
    }
  }
} catch (e) {
  console.error("FATAL: Database migration failed", e);
}

// --- Dummy ML Dataset Generation (10,000 records) ---
if (!fs.existsSync("data/vehicle_scoring_dataset.csv")) {
  const brands = ["Ferrari", "Lamborghini", "Porsche", "McLaren", "Aston Martin", "Bugatti", "Rolls Royce"];
  const headers = "id,brand,model_year,condition_score,maintenance_score,exterior_score,interior_score,market_value_usd\n";
  let dataset = headers;
  
  for (let i = 0; i < 10000; i++) {
    const brand = brands[Math.floor(Math.random() * brands.length)];
    const year = 2010 + Math.floor(Math.random() * 15);
    const cond = 50 + Math.floor(Math.random() * 50);
    const maint = 40 + Math.floor(Math.random() * 60);
    const ext = 50 + Math.floor(Math.random() * 50);
    const int = 50 + Math.floor(Math.random() * 50);
    const value = (cond + maint + ext + int) * (2025 - year + 5) * 500;
    dataset += `${i},${brand},${year},${cond},${maint},${ext},${int},${value}\n`;
  }
  fs.writeFileSync("data/vehicle_scoring_dataset.csv", dataset);
  console.log("Generated 10,000 ML training records in data/vehicle_scoring_dataset.csv");
}

// Middleware
app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static('uploads'));

// --- Helpers ---

async function fetchBase64FromUpload(imageUrl: string) {
  if (imageUrl && imageUrl.startsWith('/uploads/')) {
    const filePath = path.join(process.cwd(), imageUrl);
    if (fs.existsSync(filePath)) {
      return fs.readFileSync(filePath, { encoding: 'base64' });
    }
  }
  return null;
}

// --- API Routes ---

// Auth
app.post("/api/auth/signup", (req, res) => {
  const { email, password, role } = req.body;
  console.log(`[AUTH] Signup attempt for: ${email} as ${role}`);
  const id = Math.random().toString(36).substr(2, 9);
  const hashedPassword = bcrypt.hashSync(password, 10);
  
  try {
    const info = db.prepare("INSERT INTO users (id, email, password, role) VALUES (?, ?, ?, ?)").run(id, email, hashedPassword, role);
    console.log(`[AUTH] Signup successful for ${email}`);
    res.json({ success: true, user: { id, email, role } });
  } catch (e: any) {
    if (e.code === 'SQLITE_CONSTRAINT_UNIQUE' || e.message.includes('UNIQUE constraint failed')) {
      console.log(`[AUTH] Signup failed: Email ${email} already exists.`);
      return res.status(400).json({ error: "Identity already exists. Please use the Sign In tab." });
    }
    console.error(`[AUTH] Signup error for ${email}:`, e);
    res.status(500).json({ error: "Failed to create identity. Please try again." });
  }
});

app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body;
  console.log(`[AUTH] Login attempt for: ${email}`);
  try {
    const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email) as any;
    
    if (user) {
      const isMatch = bcrypt.compareSync(password, user.password);
      console.log(`[AUTH] User found. Password match: ${isMatch}`);
      if (isMatch) {
        return res.json({ success: true, user: { id: user.id, email: user.email, role: user.role } });
      }
    } else {
      console.log(`[AUTH] User not found: ${email}`);
    }
    res.status(401).json({ error: "Invalid credentials" });
  } catch (e) {
    console.error(`[AUTH] Login database error for ${email}:`, e);
    res.status(500).json({ error: "Internal server error during login" });
  }
});

// Image Upload API
app.post("/api/upload", upload.single('image'), (req: any, res) => {
  if (req.file) {
    res.json({ success: true, url: `/uploads/${req.file.filename}` });
  } else {
    res.status(400).json({ error: "Upload failed" });
  }
});

app.post("/api/upload-multiple", upload.array('images', 10), (req: any, res) => {
  if (req.files) {
    const urls = req.files.map((file: any) => `/uploads/${file.filename}`);
    res.json({ success: true, urls });
  } else {
    res.status(400).json({ error: "Upload failed" });
  }
});

// Marketplace / Inventory
app.get("/api/cars", (req, res) => {
  const { excludeUserId, all } = req.query;
  let cars;
  if (excludeUserId) {
    cars = db.prepare(`
      SELECT cars.*, users.email as owner_email, users.role as owner_role
      FROM cars 
      JOIN users ON cars.owner_id = users.id 
      WHERE cars.owner_id != ? AND (cars.status = 'available' OR cars.status = 'requested_insurance')
    `).all(excludeUserId);
  } else if (all === 'true') {
    cars = db.prepare(`
      SELECT cars.*, users.email as owner_email, users.role as owner_role, buyers.email as buyer_email
      FROM cars 
      JOIN users ON cars.owner_id = users.id 
      LEFT JOIN users as buyers ON cars.buyer_id = buyers.id
    `).all();
  } else {
    cars = db.prepare(`
      SELECT cars.*, users.email as owner_email, users.role as owner_role
      FROM cars 
      JOIN users ON cars.owner_id = users.id 
      WHERE cars.status = 'available'
    `).all();
  }
  res.json(cars);
});

app.post("/api/cars", (req, res) => {
  const { name, price, description, main_image, images, owner_id } = req.body;
  const id = Math.random().toString(36).substr(2, 9);
  
  try {
    const insert = db.transaction(() => {
      db.prepare("INSERT INTO cars (id, name, price, description, image_url, owner_id, status) VALUES (?, ?, ?, ?, ?, ?, 'available')")
        .run(id, name, price, description, main_image || images[0], owner_id);
      
      if (images && Array.isArray(images)) {
        const stmt = db.prepare("INSERT INTO car_images (id, car_id, image_url) VALUES (?, ?, ?)");
        images.forEach(url => {
          stmt.run(Math.random().toString(36).substr(2, 9), id, url);
        });
      }
    });
    insert();
    res.json({ success: true, carId: id });
  } catch (e) {
    console.error("Error creating car:", e);
    res.status(500).json({ error: "Failed to create car" });
  }
});

app.get("/api/cars/:id", (req, res) => {
  const { id } = req.params;
  const car = db.prepare(`
    SELECT cars.*, users.email as owner_email, users.role as owner_role
    FROM cars 
    JOIN users ON cars.owner_id = users.id 
    WHERE cars.id = ?
  `).get(id) as any;

  if (!car) return res.status(404).json({ error: "Car not found" });

  const images = db.prepare("SELECT image_url FROM car_images WHERE car_id = ?").all(id);
  car.gallery = images.map((img: any) => img.image_url);
  
  res.json(car);
});

app.delete("/api/cars/:id", (req, res) => {
  const { id } = req.params;
  console.log(`[DELETE] Request to delete car: ${id}`);
  try {
    const deleteOp = db.transaction(() => {
      const claims = db.prepare("DELETE FROM insurance_claims WHERE car_id = ?").run(id);
      const txs = db.prepare("DELETE FROM transactions WHERE car_id = ?").run(id);
      const cars = db.prepare("DELETE FROM cars WHERE id = ?").run(id);
      console.log(`[DELETE] Deleted ${claims.changes} claims, ${txs.changes} transactions, ${cars.changes} cars`);
    });
    deleteOp();
    res.json({ success: true });
  } catch (e) {
    console.error(`[DELETE] Error deleting car ${id}:`, e);
    res.status(500).json({ error: "Failed to delete record" });
  }
});

app.get("/api/cars/user/:userId", (req, res) => {
  const { userId } = req.params;
  const cars = db.prepare("SELECT * FROM cars WHERE owner_id = ?").all(userId);
  res.json(cars);
});

// Purchase Workflow
app.post("/api/cars/purchase/request", (req, res) => {
  const { carId, buyerId } = req.body;
  console.log(`[PURCHASE] Request for car ${carId} from buyer ${buyerId}`);
  try {
    const result = db.prepare("UPDATE cars SET status = 'pending_purchase', buyer_id = ? WHERE id = ?").run(buyerId, carId);
    console.log(`[PURCHASE] Update result: ${result.changes} rows affected`);
    if (result.changes === 0) {
      return res.status(404).json({ success: false, error: "Car not found or already sold" });
    }
    res.json({ success: true });
  } catch (e) {
    console.error(`[PURCHASE] Error requesting purchase:`, e);
    res.status(500).json({ error: "Failed to request purchase" });
  }
});

app.post("/api/cars/purchase/approve", (req, res) => {
  const { carId } = req.body;
  try {
    const car = db.prepare("SELECT * FROM cars WHERE id = ?").get(carId) as any;
    if (!car || !car.buyer_id) return res.status(400).json({ error: "Invalid purchase request" });

    const approve = db.transaction(() => {
      // Transfer ownership
      db.prepare("UPDATE cars SET owner_id = ?, status = 'available', buyer_id = NULL WHERE id = ?").run(car.buyer_id, carId);
      
      // Record transaction
      const txId = Math.random().toString(36).substr(2, 9);
      db.prepare("INSERT INTO transactions (id, car_id, buyer_id, seller_id, amount) VALUES (?, ?, ?, ?, ?)")
        .run(txId, carId, car.buyer_id, car.owner_id, car.price);
    });
    approve();
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: "Failed to approve purchase" });
  }
});

app.post("/api/cars/purchase/reject", (req, res) => {
  const { carId } = req.body;
  try {
    db.prepare("UPDATE cars SET status = 'available', buyer_id = NULL WHERE id = ?").run(carId);
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: "Failed to reject purchase" });
  }
});

app.get("/api/cars/sales/pending", (req, res) => {
  const requests = db.prepare(`
    SELECT cars.*, users.email as buyer_email, sellers.email as owner_email
    FROM cars 
    JOIN users ON cars.buyer_id = users.id 
    JOIN users as sellers ON cars.owner_id = sellers.id
    WHERE cars.status = 'pending_purchase'
  `).all();
  res.json(requests);
});

// Insurance
app.post("/api/insurance/request", (req, res) => {
  const { carId, userId } = req.body;
  const id = Math.random().toString(36).substr(2, 9);
  
  const request = db.transaction(() => {
    db.prepare("INSERT INTO insurance_claims (id, car_id, user_id, status) VALUES (?, ?, ?, 'pending')").run(id, carId, userId);
    db.prepare("UPDATE cars SET status = 'requested_insurance' WHERE id = ?").run(carId);
  });
  
  try {
    request();
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: "Failed to broadcast insurance request" });
  }
});

app.get("/api/insurance/pending", (req, res) => {
  const claims = db.prepare(`
    SELECT insurance_claims.*, cars.name as car_name, cars.image_url, cars.description, users.email as user_email 
    FROM insurance_claims 
    JOIN cars ON insurance_claims.car_id = cars.id 
    JOIN users ON insurance_claims.user_id = users.id
    WHERE insurance_claims.status = 'pending'
  `).all();
  res.json(claims);
});

app.get("/api/insurance/claim/:id", (req, res) => {
  const { id } = req.params;
  const claim = db.prepare(`
    SELECT insurance_claims.*, cars.name as car_name, cars.image_url, cars.description, users.email as user_email 
    FROM insurance_claims 
    JOIN cars ON insurance_claims.car_id = cars.id 
    JOIN users ON insurance_claims.user_id = users.id
    WHERE insurance_claims.id = ?
  `).get(id) as any;

  if (!claim) return res.status(404).json({ error: "Not found" });
  res.json(claim);
});

app.post("/api/insurance/submit-evaluation", (req, res) => {
  const { claimId, insurerId, score, claimAmount, reasoning } = req.body;
  try {
    const update = db.transaction(() => {
      db.prepare(`
        UPDATE insurance_claims 
        SET insurer_id = ?, status = 'approved', score = ?, claim_amount = ?, reasoning = ? 
        WHERE id = ?
      `).run(insurerId, score, claimAmount, reasoning, claimId);
      
      const claim = db.prepare("SELECT car_id FROM insurance_claims WHERE id = ?").get(claimId) as any;
      if (claim) {
        db.prepare("UPDATE cars SET status = 'available' WHERE id = ?").run(claim.car_id);
      }
    });
    update();
    res.json({ success: true });
  } catch (e) {
    console.error("Evaluation update error:", e);
    res.status(500).json({ error: "Failed to update record" });
  }
});

app.get("/api/insurance/history/:insurerId", (req, res) => {
  const { insurerId } = req.params;
  const history = db.prepare(`
    SELECT insurance_claims.*, cars.name as car_name, cars.image_url, users.email as user_email 
    FROM insurance_claims 
    JOIN cars ON insurance_claims.car_id = cars.id 
    JOIN users ON insurance_claims.user_id = users.id
    WHERE insurance_claims.insurer_id = ? AND insurance_claims.status = 'approved'
    ORDER BY insurance_claims.id DESC
  `).all(insurerId);
  res.json(history);
});

// Company Sales History
app.get("/api/company/history", (req, res) => {
  const history = db.prepare(`
    SELECT transactions.*, cars.name as car_name, buyers.email as buyer_email, sellers.email as seller_email
    FROM transactions
    JOIN cars ON transactions.car_id = cars.id
    JOIN users as buyers ON transactions.buyer_id = buyers.id
    JOIN users as sellers ON transactions.seller_id = sellers.id
  `).all();
  res.json(history);
});

async function startServer() {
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
