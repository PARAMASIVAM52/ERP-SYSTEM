import { z } from 'zod';
import { 
  insertUserSchema, insertProductSchema, insertCustomerSchema, insertSupplierSchema,
  insertSalesOrderSchema, insertPurchaseOrderSchema, insertGrnSchema, insertInvoiceSchema,
  products, customers, suppliers, salesOrders, purchaseOrders, grns, invoices, users
} from './schema';

// === ERROR SCHEMAS ===
export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
  unauthorized: z.object({
    message: z.string(),
  }),
};

// === EXTENDED SCHEMAS ===
// Complex inputs (e.g., creating an order with items)
export const createSalesOrderSchema = z.object({
  customerId: z.number(),
  items: z.array(z.object({
    productId: z.number(),
    quantity: z.number().min(1),
  })).min(1),
});

export const createPurchaseOrderSchema = z.object({
  supplierId: z.number(),
  expectedDeliveryDate: z.string().optional(),
  items: z.array(z.object({
    productId: z.number(),
    quantity: z.number().min(1),
  })).min(1),
});


// === API CONTRACT ===
export const api = {
  // Auth
  auth: {
    login: {
      method: 'POST' as const,
      path: '/api/login',
      input: z.object({ username: z.string(), password: z.string() }),
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        401: errorSchemas.unauthorized,
      },
    },
    logout: {
      method: 'POST' as const,
      path: '/api/logout',
      responses: { 200: z.void() },
    },
    me: {
      method: 'GET' as const,
      path: '/api/user',
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        401: z.null(), // Or 401
      },
    },
  },

  // Products
  products: {
    list: {
      method: 'GET' as const,
      path: '/api/products',
      responses: { 200: z.array(z.custom<typeof products.$inferSelect>()) },
    },
    get: {
      method: 'GET' as const,
      path: '/api/products/:id',
      responses: { 
        200: z.custom<typeof products.$inferSelect>(), 
        404: errorSchemas.notFound 
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/products',
      input: insertProductSchema,
      responses: { 201: z.custom<typeof products.$inferSelect>() },
    },
    update: {
      method: 'PUT' as const,
      path: '/api/products/:id',
      input: insertProductSchema.partial(),
      responses: { 200: z.custom<typeof products.$inferSelect>() },
    },
  },

  // Customers
  customers: {
    list: {
      method: 'GET' as const,
      path: '/api/customers',
      responses: { 200: z.array(z.custom<typeof customers.$inferSelect>()) },
    },
    create: {
      method: 'POST' as const,
      path: '/api/customers',
      input: insertCustomerSchema,
      responses: { 201: z.custom<typeof customers.$inferSelect>() },
    },
  },

  // Suppliers
  suppliers: {
    list: {
      method: 'GET' as const,
      path: '/api/suppliers',
      responses: { 200: z.array(z.custom<typeof suppliers.$inferSelect>()) },
    },
    create: {
      method: 'POST' as const,
      path: '/api/suppliers',
      input: insertSupplierSchema,
      responses: { 201: z.custom<typeof suppliers.$inferSelect>() },
    },
  },

  // Sales Orders
  salesOrders: {
    list: {
      method: 'GET' as const,
      path: '/api/sales-orders',
      responses: { 
        200: z.array(z.custom<typeof salesOrders.$inferSelect & { customer: typeof customers.$inferSelect, items: any[] }>()) 
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/sales-orders',
      input: createSalesOrderSchema,
      responses: { 201: z.custom<typeof salesOrders.$inferSelect>() },
    },
    updateStatus: {
      method: 'PUT' as const,
      path: '/api/sales-orders/:id/status',
      input: z.object({ status: z.enum(["pending", "approved", "dispatched"]) }),
      responses: { 200: z.custom<typeof salesOrders.$inferSelect>() },
    },
  },

  // Purchase Orders
  purchaseOrders: {
    list: {
      method: 'GET' as const,
      path: '/api/purchase-orders',
      responses: { 
        200: z.array(z.custom<typeof purchaseOrders.$inferSelect & { supplier: typeof suppliers.$inferSelect }>()) 
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/purchase-orders',
      input: createPurchaseOrderSchema,
      responses: { 201: z.custom<typeof purchaseOrders.$inferSelect>() },
    },
    updateStatus: {
      method: 'PUT' as const,
      path: '/api/purchase-orders/:id/status',
      input: z.object({ status: z.enum(["ordered", "received"]) }),
      responses: { 200: z.custom<typeof purchaseOrders.$inferSelect>() },
    },
  },

  // GRNs
  grns: {
    create: {
      method: 'POST' as const,
      path: '/api/grns',
      input: insertGrnSchema,
      responses: { 201: z.custom<typeof grns.$inferSelect>() },
    },
    list: {
        method: 'GET' as const,
        path: '/api/grns',
        responses: { 200: z.array(z.custom<typeof grns.$inferSelect>()) },
    }
  },

  // Invoices
  invoices: {
    list: {
      method: 'GET' as const,
      path: '/api/invoices',
      responses: { 200: z.array(z.custom<typeof invoices.$inferSelect>()) },
    },
    create: {
      method: 'POST' as const,
      path: '/api/invoices', // Generate from Sales Order
      input: z.object({ salesOrderId: z.number() }),
      responses: { 201: z.custom<typeof invoices.$inferSelect>() },
    },
    download: {
      method: 'GET' as const,
      path: '/api/invoices/:id/pdf',
      responses: { 200: z.any() }, // Stream
    },
  },

  // Dashboard
  dashboard: {
    stats: {
      method: 'GET' as const,
      path: '/api/dashboard/stats',
      responses: { 
        200: z.object({
          totalSales: z.number(),
          totalPurchases: z.number(),
          lowStockCount: z.number(),
          pendingOrders: z.number(),
        }) 
      },
    },
  },
};

// === HELPERS ===
export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      url = url.replace(`:${key}`, String(value));
    });
  }
  return url;
}
