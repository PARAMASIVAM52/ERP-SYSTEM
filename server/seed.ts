import { storage } from "./storage";
import { scrypt, randomBytes } from "crypto";
import { promisify } from "util";

const scryptAsync = promisify(scrypt);

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

export async function seed() {
  const existingUser = await storage.getUserByUsername("admin");
  if (existingUser) return;

  console.log("Seeding database...");

  // 1. Users
  const adminPassword = await hashPassword("admin123");
  const salesPassword = await hashPassword("sales123");
  
  await storage.createUser({
    username: "admin",
    password: adminPassword,
    fullName: "System Admin",
    role: "admin"
  });

  await storage.createUser({
    username: "sales",
    password: salesPassword,
    fullName: "Sales Executive",
    role: "sales_executive"
  });

  await storage.createUser({
    username: "purchase",
    password: await hashPassword("purchase123"),
    fullName: "Purchase Manager",
    role: "purchase_manager"
  });

  // 2. Products
  await storage.createProduct({
    name: "Dell XPS 15",
    sku: "LAP-DELL-001",
    category: "Electronics",
    description: "High performance laptop",
    unitPrice: "1500.00",
    currentStock: 50,
    reorderLevel: 10
  });

  await storage.createProduct({
    name: "Logitech MX Master 3",
    sku: "ACC-LOGI-001",
    category: "Accessories",
    description: "Wireless Mouse",
    unitPrice: "99.99",
    currentStock: 100,
    reorderLevel: 20
  });

  // 3. Customers
  await storage.createCustomer({
    name: "Acme Corp",
    email: "contact@acme.com",
    phone: "555-0123",
    address: "123 Industrial Way, Tech City",
    gstin: "27AABCU9603R1ZN"
  });

  // 4. Suppliers
  await storage.createSupplier({
    name: "Global Electronics Ltd",
    email: "sales@globalelectronics.com",
    phone: "555-0987",
    address: "456 Supply Chain Blvd, Logistics City",
    gstin: "27XYZCU9603R1ZN"
  });

  console.log("Database seeded successfully!");
}
