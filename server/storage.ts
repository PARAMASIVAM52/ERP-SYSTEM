import { db } from "./db";
import { 
  users, products, customers, suppliers, salesOrders, salesOrderItems, 
  purchaseOrders, purchaseOrderItems, grns, invoices,
  type User, type Product, type Customer, type Supplier, 
  type SalesOrder, type PurchaseOrder, type Grn, type Invoice
} from "@shared/schema";
import { eq, sql } from "drizzle-orm";
import type { 
  createSalesOrderSchema, createPurchaseOrderSchema 
} from "@shared/routes";
import { z } from "zod";

export interface IStorage {
  // User & Auth
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: typeof users.$inferInsert): Promise<User>;

  // Products
  getProducts(): Promise<Product[]>;
  getProduct(id: number): Promise<Product | undefined>;
  createProduct(product: typeof products.$inferInsert): Promise<Product>;
  updateProduct(id: number, product: Partial<typeof products.$inferInsert>): Promise<Product>;

  // Customers & Suppliers
  getCustomers(): Promise<Customer[]>;
  createCustomer(customer: typeof customers.$inferInsert): Promise<Customer>;
  getSuppliers(): Promise<Supplier[]>;
  createSupplier(supplier: typeof suppliers.$inferInsert): Promise<Supplier>;

  // Sales Orders
  getSalesOrders(): Promise<(SalesOrder & { customer: Customer, items: any[] })[]>;
  createSalesOrder(data: z.infer<typeof createSalesOrderSchema>): Promise<SalesOrder>;
  updateSalesOrderStatus(id: number, status: string): Promise<SalesOrder>;

  // Purchase Orders
  getPurchaseOrders(): Promise<(PurchaseOrder & { supplier: Supplier })[]>;
  createPurchaseOrder(data: z.infer<typeof createPurchaseOrderSchema>): Promise<PurchaseOrder>;
  updatePurchaseOrderStatus(id: number, status: string): Promise<PurchaseOrder>;

  // GRNs
  getGrns(): Promise<Grn[]>;
  createGrn(grn: typeof grns.$inferInsert): Promise<Grn>;

  // Invoices
  getInvoices(): Promise<Invoice[]>;
  createInvoice(invoice: typeof invoices.$inferInsert): Promise<Invoice>;
  
  // Dashboard
  getDashboardStats(): Promise<any>;
}

export class DatabaseStorage implements IStorage {
  // === USER ===
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(user: typeof users.$inferInsert): Promise<User> {
    const [newUser] = await db.insert(users).values(user).returning();
    return newUser;
  }

  // === PRODUCTS ===
  async getProducts(): Promise<Product[]> {
    return await db.select().from(products).orderBy(products.name);
  }

  async getProduct(id: number): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    return product;
  }

  async createProduct(product: typeof products.$inferInsert): Promise<Product> {
    const [newProduct] = await db.insert(products).values(product).returning();
    return newProduct;
  }

  async updateProduct(id: number, updates: Partial<typeof products.$inferInsert>): Promise<Product> {
    const [updated] = await db.update(products).set(updates).where(eq(products.id, id)).returning();
    return updated;
  }

  // === CUSTOMERS & SUPPLIERS ===
  async getCustomers(): Promise<Customer[]> {
    return await db.select().from(customers);
  }
  async createCustomer(data: typeof customers.$inferInsert): Promise<Customer> {
    const [res] = await db.insert(customers).values(data).returning();
    return res;
  }
  async getSuppliers(): Promise<Supplier[]> {
    return await db.select().from(suppliers);
  }
  async createSupplier(data: typeof suppliers.$inferInsert): Promise<Supplier> {
    const [res] = await db.insert(suppliers).values(data).returning();
    return res;
  }

  // === SALES ORDERS ===
  async getSalesOrders(): Promise<(SalesOrder & { customer: Customer, items: any[] })[]> {
    // Basic implementation - in real app would use strict joins
    const orders = await db.query.salesOrders.findMany({
      with: {
        customer: true,
        items: {
          with: { product: true }
        }
      },
      orderBy: (orders, { desc }) => [desc(orders.orderDate)],
    });
    return orders;
  }

  async createSalesOrder(data: z.infer<typeof createSalesOrderSchema>): Promise<SalesOrder> {
    // Transaction to create order + items
    return await db.transaction(async (tx) => {
      // 1. Calculate total
      let total = 0;
      const itemsWithPrice = [];

      for (const item of data.items) {
        const [product] = await tx.select().from(products).where(eq(products.id, item.productId));
        if (!product) throw new Error(`Product ${item.productId} not found`);
        const lineTotal = Number(product.unitPrice) * item.quantity;
        total += lineTotal;
        itemsWithPrice.push({ ...item, unitPrice: product.unitPrice });
      }

      // 2. Create Order
      const [order] = await tx.insert(salesOrders).values({
        customerId: data.customerId,
        totalAmount: total.toString(),
        status: "pending"
      }).returning();

      // 3. Create Items
      for (const item of itemsWithPrice) {
        await tx.insert(salesOrderItems).values({
          salesOrderId: order.id,
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
        });
      }

      return order;
    });
  }

  async updateSalesOrderStatus(id: number, status: string): Promise<SalesOrder> {
    const [updated] = await db.update(salesOrders)
      .set({ status: status as any })
      .where(eq(salesOrders.id, id))
      .returning();
    
    // If dispatched, should technically decrease stock, but let's keep it simple for now or do it here
    if (status === 'dispatched') {
       // Decrease stock logic could go here
    }
    return updated;
  }

  // === PURCHASE ORDERS ===
  async getPurchaseOrders(): Promise<(PurchaseOrder & { supplier: Supplier })[]> {
    return await db.query.purchaseOrders.findMany({
      with: { supplier: true },
      orderBy: (po, { desc }) => [desc(po.orderDate)],
    });
  }

  async createPurchaseOrder(data: z.infer<typeof createPurchaseOrderSchema>): Promise<PurchaseOrder> {
    return await db.transaction(async (tx) => {
      const [order] = await tx.insert(purchaseOrders).values({
        supplierId: data.supplierId,
        expectedDeliveryDate: data.expectedDeliveryDate,
        status: "ordered"
      }).returning();

      for (const item of data.items) {
        await tx.insert(purchaseOrderItems).values({
          purchaseOrderId: order.id,
          productId: item.productId,
          quantity: item.quantity
        });
      }
      return order;
    });
  }

  async updatePurchaseOrderStatus(id: number, status: string): Promise<PurchaseOrder> {
    const [updated] = await db.update(purchaseOrders)
      .set({ status: status as any })
      .where(eq(purchaseOrders.id, id))
      .returning();
    return updated;
  }

  // === GRN & STOCK UPDATE ===
  async getGrns(): Promise<Grn[]> {
    return await db.select().from(grns);
  }

  async createGrn(data: typeof grns.$inferInsert): Promise<Grn> {
    return await db.transaction(async (tx) => {
      // 1. Create GRN
      const [grn] = await tx.insert(grns).values(data).returning();
      
      // 2. Update Purchase Order Status to 'received'
      await tx.update(purchaseOrders)
        .set({ status: 'received' })
        .where(eq(purchaseOrders.id, data.purchaseOrderId));

      // 3. Update Stock Levels
      const items = await tx.select().from(purchaseOrderItems).where(eq(purchaseOrderItems.purchaseOrderId, data.purchaseOrderId));
      
      for (const item of items) {
        await tx.execute(sql`
          UPDATE ${products} 
          SET current_stock = current_stock + ${item.quantity}
          WHERE id = ${item.productId}
        `);
      }

      return grn;
    });
  }

  // === INVOICES ===
  async getInvoices(): Promise<Invoice[]> {
    return await db.select().from(invoices);
  }

  async createInvoice(data: typeof invoices.$inferInsert): Promise<Invoice> {
    const [invoice] = await db.insert(invoices).values(data).returning();
    return invoice;
  }

  // === DASHBOARD ===
  async getDashboardStats(): Promise<any> {
    // Quick and dirty stats
    const [sales] = await db.select({ count: sql<number>`count(*)` }).from(salesOrders);
    const [purchases] = await db.select({ count: sql<number>`count(*)` }).from(purchaseOrders);
    const [lowStock] = await db.select({ count: sql<number>`count(*)` }).from(products).where(sql`current_stock < reorder_level`);
    
    return {
      totalSales: Number(sales?.count || 0),
      totalPurchases: Number(purchases?.count || 0),
      lowStockCount: Number(lowStock?.count || 0),
      pendingOrders: 0 // Placeholder
    };
  }
}

export const storage = new DatabaseStorage();
