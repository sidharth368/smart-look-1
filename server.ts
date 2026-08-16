/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { createServer as createViteServer } from "vite";
import type { DatabaseSchema, Product, User, Order, Cart, Wishlist } from "./src/types.ts";

const DB_DIR = path.join(process.cwd(), "src");
if (!fs.existsSync(DB_DIR)) {
  try {
    fs.mkdirSync(DB_DIR, { recursive: true });
  } catch (err) {
    console.error("Failed to create db directory:", err);
  }
}
const DB_FILE = path.join(DB_DIR, "db.json");

// Helper to hash passwords securely
function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password).digest("hex");
}

// Initial seed products
const DEFAULT_PRODUCTS: Product[] = [
  {
    productId: "prod_1",
    name: "Classic Denim Jacket",
    description: "Tailored from heavy-duty raw denim, this classic jacket features premium metal buttons, double breast pockets, and a clean, comfortable fit. A timeless layer that develops a rich, personalized patina with wear.",
    category: "Jackets",
    price: 2499,
    sizes: ["S", "M", "L", "XL"],
    images: [
      "https://images.unsplash.com/photo-1576995853123-5a10305d93c0?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1551537482-f2075a1d41f2?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1495105787522-5334e3ffa0ef?w=800&auto=format&fit=crop&q=80"
    ],
    stock: 24,
    createdAt: new Date().toISOString()
  },
  {
    productId: "prod_2",
    name: "Premium Linen Summer Shirt",
    description: "Crafted from 100% organic European flax linen, this shirt is extremely breathable, lightweight, and pre-washed for ultimate softness. Finished with custom wood buttons and a sophisticated relaxed collar.",
    category: "Shirts",
    price: 1699,
    sizes: ["M", "L", "XL"],
    images: [
      "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1589310243389-96a5483213a8?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?w=800&auto=format&fit=crop&q=80"
    ],
    stock: 18,
    createdAt: new Date().toISOString()
  },
  {
    productId: "prod_3",
    name: "Traditional Handloom Silk Kurta",
    description: "This elegant kurta is woven by master artisans, showcasing premium raw silk fibers with a subtle sheen. Detailed with an exquisite Mandarin collar, hidden side pockets, and neat hand-stitched detailing.",
    category: "Ethnic Wear",
    price: 3499,
    sizes: ["M", "L", "XL", "XXL"],
    images: [
      "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1618244972963-dbee1a7edc95?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1608748010899-18f300247112?w=800&auto=format&fit=crop&q=80"
    ],
    stock: 12,
    createdAt: new Date().toISOString()
  },
  {
    productId: "prod_4",
    name: "Slim Fit Stretch Chinos",
    description: "Engineered from a premium long-staple cotton twill blend with just the right amount of elastane stretch. Feature a tailored, flat-front rise, diagonal side pockets, and durable horn buttons.",
    category: "Jeans",
    price: 1899,
    sizes: ["30", "32", "34", "36"],
    images: [
      "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1479064555552-3ef4979f8908?w=800&auto=format&fit=crop&q=80"
    ],
    stock: 32,
    createdAt: new Date().toISOString()
  },
  {
    productId: "prod_5",
    name: "Textured Cotton Knit Polo",
    description: "Constructed with a highly breathable textured pique weave from 100% long-staple cotton. Classic ribbed armbands, self-fabric collar, and matching mother-of-pearl buttons.",
    category: "T-Shirts",
    price: 999,
    sizes: ["S", "M", "L", "XL"],
    images: [
      "https://images.unsplash.com/photo-1581655353564-df123a1eb820?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800&auto=format&fit=crop&q=80"
    ],
    stock: 45,
    createdAt: new Date().toISOString()
  },
  {
    productId: "prod_6",
    name: "Handcrafted Cotton Sherwani",
    description: "An elegant masterpiece featuring structured cotton-silk fabric, rich traditional patterns, a structured inner lining, and handmade jewel buttons. Perfect for grand festive celebrations.",
    category: "Ethnic Wear",
    price: 5999,
    sizes: ["M", "L", "XL"],
    images: [
      "https://images.unsplash.com/photo-1597983073493-88cd35cf93b0?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=800&auto=format&fit=crop&q=80"
    ],
    stock: 8,
    createdAt: new Date().toISOString()
  }
];

// Load / Init DB helper
function loadDatabase(): DatabaseSchema {
  try {
    const forcedAdmin = {
      adminId: "admin_dhiman",
      email: "sidharthdhiman08@gmail.com",
      passwordHash: hashPassword("sidharthdhiman123456789"),
      activeSessionId: null as string | null
    };

    if (!fs.existsSync(DB_FILE)) {
      const initialDb: DatabaseSchema = {
        users: [],
        products: DEFAULT_PRODUCTS,
        carts: [],
        wishlists: [],
        orders: [],
        messages: [],
        admin: forcedAdmin
      };
      fs.writeFileSync(DB_FILE, JSON.stringify(initialDb, null, 2), "utf-8");
      return initialDb;
    }
    const content = fs.readFileSync(DB_FILE, "utf-8");
    const data = JSON.parse(content) as DatabaseSchema;
    
    // Ensure lists are present
    if (!data.users) data.users = [];
    if (!data.products) data.products = DEFAULT_PRODUCTS;
    if (!data.carts) data.carts = [];
    if (!data.wishlists) data.wishlists = [];
    if (!data.orders) data.orders = [];
    if (!data.messages) data.messages = [];
    
    // Always force the admin credentials to match the requested owner account
    const activeSess = data.admin?.activeSessionId || null;
    data.admin = {
      ...forcedAdmin,
      activeSessionId: activeSess
    };
    saveDatabase(data);
    
    return data;
  } catch (err) {
    console.error("Database reading failed, reconstructing:", err);
    return {
      users: [],
      products: DEFAULT_PRODUCTS,
      carts: [],
      wishlists: [],
      orders: [],
      messages: [],
      admin: {
        adminId: "admin_dhiman",
        email: "sidharthdhiman08@gmail.com",
        passwordHash: hashPassword("sidharthdhiman123456789"),
        activeSessionId: null
      }
    };
  }
}

// Save database
function saveDatabase(db: DatabaseSchema) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
  } catch (err) {
    console.error("Failed to save database:", err);
  }
}

async function startServer() {
  const app = express();
  
  const isProduction = process.env.NODE_ENV === "production" || 
                       (process.env.NODE_ENV !== "development" && (
                         fs.existsSync(path.join(process.cwd(), "dist")) ||
                         (typeof __filename !== "undefined" && __filename && __filename.includes("server.cjs"))
                       ));

  const PORT = 3000;

  // Middleware
  app.use(express.json());

  // Permissive CORS middleware for public API endpoints
  app.use((req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, admin-session-id, Authorization");
    if (req.method === "OPTIONS") {
      return res.sendStatus(200);
    }
    next();
  });

  // API - Get Products
  app.get("/api/products", (req, res) => {
    const db = loadDatabase();
    res.json(db.products);
  });

  // API - Create Product (Admin verification is done via activeSessionId header)
  app.post("/api/products", (req, res) => {
    const adminSessionId = req.headers["admin-session-id"] as string;
    const db = loadDatabase();

    if (!adminSessionId || db.admin.activeSessionId !== adminSessionId) {
      return res.status(401).json({ error: "Unauthorized admin session or session expired." });
    }

    const { name, description, category, price, sizes, images, stock } = req.body;
    if (!name || !price || !sizes || !images || images.length === 0) {
      return res.status(400).json({ error: "Missing required product fields." });
    }

    const newProduct: Product = {
      productId: "prod_" + crypto.randomBytes(8).toString("hex"),
      name,
      description: description || "",
      category: category || "Uncategorized",
      price: Number(price),
      sizes: Array.isArray(sizes) ? sizes : [sizes],
      images: Array.isArray(images) ? images : [images],
      stock: Number(stock) || 0,
      createdAt: new Date().toISOString()
    };

    db.products.push(newProduct);
    saveDatabase(db);
    res.status(201).json(newProduct);
  });

  // API - Edit Product
  app.put("/api/products/:id", (req, res) => {
    const adminSessionId = req.headers["admin-session-id"] as string;
    const db = loadDatabase();

    if (!adminSessionId || db.admin.activeSessionId !== adminSessionId) {
      return res.status(401).json({ error: "Unauthorized admin session or session expired." });
    }

    const productId = req.params.id;
    const productIndex = db.products.findIndex(p => p.productId === productId);
    if (productIndex === -1) {
      return res.status(404).json({ error: "Product not found." });
    }

    const { name, description, category, price, sizes, images, stock } = req.body;
    const currentProduct = db.products[productIndex];

    const updatedProduct: Product = {
      ...currentProduct,
      name: name !== undefined ? name : currentProduct.name,
      description: description !== undefined ? description : currentProduct.description,
      category: category !== undefined ? category : currentProduct.category,
      price: price !== undefined ? Number(price) : currentProduct.price,
      sizes: sizes !== undefined ? (Array.isArray(sizes) ? sizes : [sizes]) : currentProduct.sizes,
      images: images !== undefined ? (Array.isArray(images) ? images : [images]) : currentProduct.images,
      stock: stock !== undefined ? Number(stock) : currentProduct.stock
    };

    db.products[productIndex] = updatedProduct;
    saveDatabase(db);
    res.json(updatedProduct);
  });

  // API - Delete Product
  app.delete("/api/products/:id", (req, res) => {
    const adminSessionId = req.headers["admin-session-id"] as string;
    const db = loadDatabase();

    if (!adminSessionId || db.admin.activeSessionId !== adminSessionId) {
      return res.status(401).json({ error: "Unauthorized admin session or session expired." });
    }

    const productId = req.params.id;
    const initialLength = db.products.length;
    db.products = db.products.filter(p => p.productId !== productId);

    if (db.products.length === initialLength) {
      return res.status(404).json({ error: "Product not found." });
    }

    saveDatabase(db);
    res.json({ success: true, message: "Product deleted successfully." });
  });

  // API - User Authentication: Sign Up
  app.post("/api/auth/signup", (req, res) => {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: "Name, email, and password are required." });
    }

    const db = loadDatabase();
    const existing = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (existing) {
      return res.status(400).json({ error: "An account with this email already exists." });
    }

    const newUser: User & { passwordHash: string } = {
      uid: "user_" + crypto.randomBytes(8).toString("hex"),
      name,
      email,
      emailVerified: false,
      authProvider: "email",
      createdAt: new Date().toISOString(),
      passwordHash: hashPassword(password)
    };

    db.users.push(newUser);
    saveDatabase(db);

    // Return the user without the password hash
    const { passwordHash: _, ...userWithoutPassword } = newUser;
    res.status(201).json(userWithoutPassword);
  });

  // API - User Authentication: Login
  app.post("/api/auth/login", (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required." });
    }

    const db = loadDatabase();
    // In our system, DB stores password hashes with user objects in db.json for simplicity
    const user = db.users.find(u => u.email.toLowerCase() === email.toLowerCase()) as (User & { passwordHash?: string }) | undefined;

    if (!user || !user.passwordHash || user.passwordHash !== hashPassword(password)) {
      return res.status(400).json({ error: "Invalid email or password." });
    }

    const { passwordHash: _, ...userWithoutPassword } = user;
    res.json(userWithoutPassword);
  });

  // API - User Authentication: Google Sign-In Simulation
  // Creates or signs in a Google user. Standard Google sign-in is pre-verified.
  app.post("/api/auth/google-login", (req, res) => {
    const { name, email } = req.body;
    if (!email || !name) {
      return res.status(400).json({ error: "Email and name are required." });
    }

    const db = loadDatabase();
    let user = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());

    if (!user) {
      user = {
        uid: "user_" + crypto.randomBytes(8).toString("hex"),
        name,
        email,
        emailVerified: true, // Google Sign-in accounts are pre-verified
        authProvider: "google",
        createdAt: new Date().toISOString()
      };
      db.users.push(user);
      saveDatabase(db);
    } else {
      // If password-based account already exists, we can link or authorize it
      if (user.authProvider !== "google") {
        user.authProvider = "google";
        user.emailVerified = true;
        saveDatabase(db);
      }
    }

    res.json(user);
  });

  // API - Verify Email Simulation
  app.post("/api/auth/verify-email", (req, res) => {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: "Email is required." });
    }

    const db = loadDatabase();
    const userIndex = db.users.findIndex(u => u.email.toLowerCase() === email.toLowerCase());
    if (userIndex === -1) {
      return res.status(404).json({ error: "User not found." });
    }

    db.users[userIndex].emailVerified = true;
    saveDatabase(db);

    res.json({ success: true, message: "Email verification successful!", user: db.users[userIndex] });
  });

  // API - Fetch Cart
  app.get("/api/cart/:userId", (req, res) => {
    const { userId } = req.params;
    const db = loadDatabase();
    const cart = db.carts.find(c => c.userId === userId);
    res.json(cart ? cart.items : []);
  });

  // API - Save Cart
  app.post("/api/cart/:userId", (req, res) => {
    const { userId } = req.params;
    const { items } = req.body;
    if (!Array.isArray(items)) {
      return res.status(400).json({ error: "Items must be an array." });
    }

    const db = loadDatabase();
    const cartIndex = db.carts.findIndex(c => c.userId === userId);

    if (cartIndex > -1) {
      db.carts[cartIndex].items = items;
    } else {
      db.carts.push({ userId, items });
    }

    saveDatabase(db);
    res.json({ success: true });
  });

  // API - Fetch Wishlist
  app.get("/api/wishlist/:userId", (req, res) => {
    const { userId } = req.params;
    const db = loadDatabase();
    const wishlist = db.wishlists.find(w => w.userId === userId);
    res.json(wishlist ? wishlist.productIds : []);
  });

  // API - Save Wishlist
  app.post("/api/wishlist/:userId", (req, res) => {
    const { userId } = req.params;
    const { productIds } = req.body;
    if (!Array.isArray(productIds)) {
      return res.status(400).json({ error: "Product IDs must be an array." });
    }

    const db = loadDatabase();
    const wishlistIndex = db.wishlists.findIndex(w => w.userId === userId);

    if (wishlistIndex > -1) {
      db.wishlists[wishlistIndex].productIds = productIds;
    } else {
      db.wishlists.push({ userId, productIds });
    }

    saveDatabase(db);
    res.json({ success: true });
  });

  // API - Orders: Place Order
  app.post("/api/orders", (req, res) => {
    const { userId, customerDetails, items, totalAmount } = req.body;
    if (!userId || !customerDetails || !items || !totalAmount) {
      return res.status(400).json({ error: "Missing required order details." });
    }

    const db = loadDatabase();

    // Verify user is verified (only enforced if they check out as a registered user)
    const user = db.users.find(u => u.uid === userId);
    if (user && !user.emailVerified) {
      return res.status(403).json({ error: "Your email must be verified to place an order." });
    }

    const newOrder: Order = {
      orderId: req.body.orderId || "ORD-" + Math.floor(100000 + Math.random() * 900000),
      userId,
      customerDetails,
      items,
      totalAmount: Number(totalAmount),
      status: "Processing",
      createdAt: req.body.createdAt || new Date().toISOString()
    };

    db.orders.push(newOrder);
    
    // Decrement stock levels safely
    for (const item of items) {
      const prod = db.products.find(p => p.productId === item.productId);
      if (prod) {
        prod.stock = Math.max(0, prod.stock - item.quantity);
      }
    }

    // Clear cart in backend
    const cartIndex = db.carts.findIndex(c => c.userId === userId);
    if (cartIndex > -1) {
      db.carts[cartIndex].items = [];
    }

    saveDatabase(db);
    res.status(201).json(newOrder);
  });

  // API - Orders: Retrieve History
  app.get("/api/orders/:userId", (req, res) => {
    const { userId } = req.params;
    const db = loadDatabase();
    const userOrders = db.orders.filter(o => o.userId === userId);
    res.json(userOrders);
  });

  // API - Admin Login
  app.post("/api/admin/login", (req, res) => {
    const { email, password } = req.body;
    const db = loadDatabase();

    if (email.toLowerCase() !== db.admin.email.toLowerCase() || hashPassword(password) !== db.admin.passwordHash) {
      return res.status(401).json({ error: "Invalid admin email or password." });
    }

    // Single active session enforcement: generate new unique session token
    const newSessionId = crypto.randomBytes(24).toString("hex");
    db.admin.activeSessionId = newSessionId;
    
    saveDatabase(db);
    res.json({ adminId: db.admin.adminId, email: db.admin.email, adminSessionId: newSessionId });
  });

  // API - Admin Firebase Login (called when admin is already authenticated via Firebase Auth)
  app.post("/api/admin/firebase-login", (req, res) => {
    const { email } = req.body;
    const db = loadDatabase();

    if (!email || email.toLowerCase() !== db.admin.email.toLowerCase()) {
      return res.status(401).json({ error: "Unauthorized email for administrator access." });
    }

    // Preserve the active session ID on refresh to fulfill the single-session requirement
    let sessionId = db.admin.activeSessionId;
    if (!sessionId) {
      sessionId = crypto.randomBytes(24).toString("hex");
      db.admin.activeSessionId = sessionId;
      saveDatabase(db);
    }

    res.json({ adminId: db.admin.adminId, email: db.admin.email, adminSessionId: sessionId });
  });

  // API - Validate Admin Session
  app.get("/api/admin/validate-session", (req, res) => {
    const adminSessionId = req.headers["admin-session-id"] as string;
    const db = loadDatabase();

    if (!adminSessionId || db.admin.activeSessionId !== adminSessionId) {
      return res.status(401).json({ error: "Your session was terminated. Admin account was accessed elsewhere." });
    }

    res.json({ valid: true });
  });

  // API - Admin: Retrieve All Orders
  app.get("/api/admin/orders", (req, res) => {
    const adminSessionId = req.headers["admin-session-id"] as string;
    const db = loadDatabase();

    if (!adminSessionId || db.admin.activeSessionId !== adminSessionId) {
      return res.status(401).json({ error: "Unauthorized admin session or session expired." });
    }

    // Sort by newest first
    const sortedOrders = [...db.orders].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json(sortedOrders);
  });

  // API - Admin: Retrieve All Registered Customers
  app.get("/api/admin/customers", (req, res) => {
    const adminSessionId = req.headers["admin-session-id"] as string;
    const db = loadDatabase();

    if (!adminSessionId || db.admin.activeSessionId !== adminSessionId) {
      return res.status(401).json({ error: "Unauthorized admin session or session expired." });
    }

    // Map users to remove passwordHash security leak
    const customers = (db.users as any[]).map(({ passwordHash, ...user }) => user);
    res.json(customers);
  });

  // API - Admin: Update Order Status
  app.put("/api/admin/orders/:orderId/status", (req, res) => {
    const adminSessionId = req.headers["admin-session-id"] as string;
    const db = loadDatabase();

    if (!adminSessionId || db.admin.activeSessionId !== adminSessionId) {
      return res.status(401).json({ error: "Unauthorized admin session or session expired." });
    }

    const { orderId } = req.params;
    const { status } = req.body;

    if (status !== "Processing" && status !== "Confirmed" && status !== "Not Confirmed") {
      return res.status(400).json({ error: "Invalid status value." });
    }

    const orderIndex = db.orders.findIndex(o => o.orderId === orderId);
    if (orderIndex === -1) {
      return res.status(404).json({ error: "Order not found." });
    }

    db.orders[orderIndex].status = status;
    saveDatabase(db);
    res.json(db.orders[orderIndex]);
  });

  // API - Submit Contact Message/Inquiry (Public)
  app.post("/api/messages", (req, res) => {
    try {
      const { name, email, phone, subject, content } = req.body;
      if (!name || !email || !content) {
        return res.status(400).json({ error: "Missing required contact inquiry fields." });
      }

      const db = loadDatabase();
      const newMessage = {
        messageId: "MSG-" + Math.floor(100000 + Math.random() * 900000),
        name,
        email,
        phone: phone || "",
        subject: subject || "Customer Contact Inquiry",
        content,
        isRead: false,
        createdAt: new Date().toISOString()
      };

      db.messages.push(newMessage);
      saveDatabase(db);
      res.status(201).json(newMessage);
    } catch (err: any) {
      console.error("Failed to submit message", err);
      res.status(500).json({ error: "Internal server error submitting message." });
    }
  });

  // API - Admin: Retrieve All Messages
  app.get("/api/admin/messages", (req, res) => {
    try {
      const adminSessionId = req.headers["admin-session-id"] as string;
      const db = loadDatabase();

      if (!adminSessionId || db.admin.activeSessionId !== adminSessionId) {
        return res.status(401).json({ error: "Unauthorized admin session or session expired." });
      }

      const sortedMessages = [...db.messages].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      res.json(sortedMessages);
    } catch (err: any) {
      console.error("Failed to fetch admin messages", err);
      res.status(500).json({ error: "Internal server error fetching messages." });
    }
  });

  // API - Admin: Mark Message as Read
  app.put("/api/admin/messages/:messageId/read", (req, res) => {
    try {
      const adminSessionId = req.headers["admin-session-id"] as string;
      const db = loadDatabase();

      if (!adminSessionId || db.admin.activeSessionId !== adminSessionId) {
        return res.status(401).json({ error: "Unauthorized admin session or session expired." });
      }

      const { messageId } = req.params;
      const { isRead } = req.body;

      const messageIndex = db.messages.findIndex(m => m.messageId === messageId);
      if (messageIndex === -1) {
        return res.status(404).json({ error: "Message not found." });
      }

      db.messages[messageIndex].isRead = typeof isRead === "boolean" ? isRead : true;
      saveDatabase(db);
      res.json(db.messages[messageIndex]);
    } catch (err: any) {
      console.error("Failed to update message status", err);
      res.status(500).json({ error: "Internal server error updating message status." });
    }
  });

  // API - Admin: Delete Message
  app.delete("/api/admin/messages/:messageId", (req, res) => {
    try {
      const adminSessionId = req.headers["admin-session-id"] as string;
      const db = loadDatabase();

      if (!adminSessionId || db.admin.activeSessionId !== adminSessionId) {
        return res.status(401).json({ error: "Unauthorized admin session or session expired." });
      }

      const { messageId } = req.params;
      const messageIndex = db.messages.findIndex(m => m.messageId === messageId);
      if (messageIndex === -1) {
        return res.status(404).json({ error: "Message not found." });
      }

      db.messages.splice(messageIndex, 1);
      saveDatabase(db);
      res.json({ success: true, message: "Message deleted successfully." });
    } catch (err: any) {
      console.error("Failed to delete message", err);
      res.status(500).json({ error: "Internal server error deleting message." });
    }
  });

  // Vite middleware / SPA route configuration
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    let distPath = path.join(process.cwd(), "dist");
    if (!fs.existsSync(path.join(distPath, "index.html")) && typeof __dirname !== "undefined") {
      distPath = __dirname;
    }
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
