import { pgTable, text, serial, integer, boolean, timestamp, decimal, date } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// === ENUMS ===
export const userRoles = ["admin", "sales_executive", "purchase_manager", "inventory_manager", "accountant"] as const;
export const salesStatus = ["pending", "approved", "dispatched"] as const;
export const purchaseStatus = ["ordered", "received"] as const;
export const invoiceStatus = ["unpaid", "paid"] as const;

// === TABLES ===

// 1. Users & Auth
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(), // Hashed
  fullName: text("full_name").notNull(),
  role: text("role", { enum: userRoles }).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// 2. Products
export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  sku: text("sku").notNull().unique(),
  category: text("category").notNull(),
  description: text("description"),
  unitPrice: decimal("unit_price", { precision: 10, scale: 2 }).notNull().default("0"),
  currentStock: integer("current_stock").notNull().default(0),
  reorderLevel: integer("reorder_level").notNull().default(10),
  createdAt: timestamp("created_at").defaultNow(),
});

// 3. Customers
export const customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  address: text("address").notNull(),
  gstin: text("gstin"),
  createdAt: timestamp("created_at").defaultNow(),
});

// 4. Suppliers
export const suppliers = pgTable("suppliers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  address: text("address").notNull(),
  gstin: text("gstin"),
  createdAt: timestamp("created_at").defaultNow(),
});

// 5. Sales Orders
export const salesOrders = pgTable("sales_orders", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").references(() => customers.id).notNull(),
  orderDate: timestamp("order_date").defaultNow(),
  status: text("status", { enum: salesStatus }).default("pending").notNull(),
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }).default("0"),
});

export const salesOrderItems = pgTable("sales_order_items", {
  id: serial("id").primaryKey(),
  salesOrderId: integer("sales_order_id").references(() => salesOrders.id).notNull(),
  productId: integer("product_id").references(() => products.id).notNull(),
  quantity: integer("quantity").notNull(),
  unitPrice: decimal("unit_price", { precision: 10, scale: 2 }).notNull(), // Snapshot price
});

// 6. Purchase Orders
export const purchaseOrders = pgTable("purchase_orders", {
  id: serial("id").primaryKey(),
  supplierId: integer("supplier_id").references(() => suppliers.id).notNull(),
  orderDate: timestamp("order_date").defaultNow(),
  expectedDeliveryDate: date("expected_delivery_date"),
  status: text("status", { enum: purchaseStatus }).default("ordered").notNull(),
});

export const purchaseOrderItems = pgTable("purchase_order_items", {
  id: serial("id").primaryKey(),
  purchaseOrderId: integer("purchase_order_id").references(() => purchaseOrders.id).notNull(),
  productId: integer("product_id").references(() => products.id).notNull(),
  quantity: integer("quantity").notNull(),
});

// 7. GRNs (Goods Receipt Notes)
export const grns = pgTable("grns", {
  id: serial("id").primaryKey(),
  purchaseOrderId: integer("purchase_order_id").references(() => purchaseOrders.id).notNull(),
  receivedDate: timestamp("received_date").defaultNow(),
  notes: text("notes"),
});

// 8. Invoices
export const invoices = pgTable("invoices", {
  id: serial("id").primaryKey(),
  salesOrderId: integer("sales_order_id").references(() => salesOrders.id).notNull(),
  invoiceDate: timestamp("invoice_date").defaultNow(),
  status: text("status", { enum: invoiceStatus }).default("unpaid").notNull(),
  pdfUrl: text("pdf_url"),
});

// === RELATIONS ===
export const salesOrdersRelations = relations(salesOrders, ({ one, many }) => ({
  customer: one(customers, { fields: [salesOrders.customerId], references: [customers.id] }),
  items: many(salesOrderItems),
  invoice: one(invoices, { fields: [salesOrders.id], references: [invoices.salesOrderId] }),
}));

export const salesOrderItemsRelations = relations(salesOrderItems, ({ one }) => ({
  order: one(salesOrders, { fields: [salesOrderItems.salesOrderId], references: [salesOrders.id] }),
  product: one(products, { fields: [salesOrderItems.productId], references: [products.id] }),
}));

export const purchaseOrdersRelations = relations(purchaseOrders, ({ one, many }) => ({
  supplier: one(suppliers, { fields: [purchaseOrders.supplierId], references: [suppliers.id] }),
  items: many(purchaseOrderItems),
  grn: one(grns, { fields: [purchaseOrders.id], references: [grns.purchaseOrderId] }),
}));

export const purchaseOrderItemsRelations = relations(purchaseOrderItems, ({ one }) => ({
  order: one(purchaseOrders, { fields: [purchaseOrderItems.purchaseOrderId], references: [purchaseOrders.id] }),
  product: one(purchaseOrderItems, { fields: [purchaseOrderItems.productId], references: [products.id] }),
}));

export const grnsRelations = relations(grns, ({ one }) => ({
  purchaseOrder: one(purchaseOrders, { fields: [grns.purchaseOrderId], references: [purchaseOrders.id] }),
}));

export const invoicesRelations = relations(invoices, ({ one }) => ({
  salesOrder: one(salesOrders, { fields: [invoices.salesOrderId], references: [salesOrders.id] }),
}));


// === SCHEMAS ===
export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertProductSchema = createInsertSchema(products).omit({ id: true, createdAt: true });
export const insertCustomerSchema = createInsertSchema(customers).omit({ id: true, createdAt: true });
export const insertSupplierSchema = createInsertSchema(suppliers).omit({ id: true, createdAt: true });
export const insertSalesOrderSchema = createInsertSchema(salesOrders).omit({ id: true, orderDate: true, totalAmount: true });
export const insertSalesOrderItemSchema = createInsertSchema(salesOrderItems).omit({ id: true });
export const insertPurchaseOrderSchema = createInsertSchema(purchaseOrders).omit({ id: true, orderDate: true });
export const insertPurchaseOrderItemSchema = createInsertSchema(purchaseOrderItems).omit({ id: true });
export const insertGrnSchema = createInsertSchema(grns).omit({ id: true, receivedDate: true });
export const insertInvoiceSchema = createInsertSchema(invoices).omit({ id: true, invoiceDate: true, pdfUrl: true });

// === TYPES ===
export type User = typeof users.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Customer = typeof customers.$inferSelect;
export type Supplier = typeof suppliers.$inferSelect;
export type SalesOrder = typeof salesOrders.$inferSelect;
export type SalesOrderItem = typeof salesOrderItems.$inferSelect;
export type PurchaseOrder = typeof purchaseOrders.$inferSelect;
export type PurchaseOrderItem = typeof purchaseOrderItems.$inferSelect;
export type Grn = typeof grns.$inferSelect;
export type Invoice = typeof invoices.$inferSelect;
