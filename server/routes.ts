import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth } from "./auth";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { seed } from "./seed"; // Import seed

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Set up passport auth
  setupAuth(app);

  // Seed DB
  seed().catch(console.error);

  // === AUTH ===
  // Login/Logout handled by setupAuth but we can expose user info
  app.get(api.auth.me.path, (req, res) => {
    if (req.isAuthenticated()) {
      res.json(req.user);
    } else {
      res.status(401).json(null);
    }
  });

  // === PRODUCTS ===
  app.get(api.products.list.path, async (req, res) => {
    const products = await storage.getProducts();
    res.json(products);
  });

  app.get(api.products.get.path, async (req, res) => {
    const product = await storage.getProduct(Number(req.params.id));
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json(product);
  });

  app.post(api.products.create.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const product = await storage.createProduct(req.body);
    res.status(201).json(product);
  });

  app.put(api.products.update.path, async (req, res) => {
    const product = await storage.updateProduct(Number(req.params.id), req.body);
    res.json(product);
  });

  // === CUSTOMERS & SUPPLIERS ===
  app.get(api.customers.list.path, async (req, res) => {
    const customers = await storage.getCustomers();
    res.json(customers);
  });
  app.post(api.customers.create.path, async (req, res) => {
    const customer = await storage.createCustomer(req.body);
    res.status(201).json(customer);
  });

  app.get(api.suppliers.list.path, async (req, res) => {
    const suppliers = await storage.getSuppliers();
    res.json(suppliers);
  });
  app.post(api.suppliers.create.path, async (req, res) => {
    const supplier = await storage.createSupplier(req.body);
    res.status(201).json(supplier);
  });

  // === SALES ORDERS ===
  app.get(api.salesOrders.list.path, async (req, res) => {
    const orders = await storage.getSalesOrders();
    res.json(orders);
  });

  app.post(api.salesOrders.create.path, async (req, res) => {
    const order = await storage.createSalesOrder(req.body);
    res.status(201).json(order);
  });

  app.put(api.salesOrders.updateStatus.path, async (req, res) => {
    const order = await storage.updateSalesOrderStatus(Number(req.params.id), req.body.status);
    res.json(order);
  });

  // === PURCHASE ORDERS ===
  app.get(api.purchaseOrders.list.path, async (req, res) => {
    const orders = await storage.getPurchaseOrders();
    res.json(orders);
  });

  app.post(api.purchaseOrders.create.path, async (req, res) => {
    const order = await storage.createPurchaseOrder(req.body);
    res.status(201).json(order);
  });

  app.put(api.purchaseOrders.updateStatus.path, async (req, res) => {
    const order = await storage.updatePurchaseOrderStatus(Number(req.params.id), req.body.status);
    res.json(order);
  });

  // === GRNs ===
  app.get(api.grns.list.path, async (req, res) => {
    const grns = await storage.getGrns();
    res.json(grns);
  });

  app.post(api.grns.create.path, async (req, res) => {
    try {
      const grn = await storage.createGrn(req.body);
      res.status(201).json(grn);
    } catch (e) {
      res.status(500).json({ message: "Failed to create GRN" });
    }
  });

  // === INVOICES ===
  app.get(api.invoices.list.path, async (req, res) => {
    const invoices = await storage.getInvoices();
    res.json(invoices);
  });

  app.post(api.invoices.create.path, async (req, res) => {
    const invoice = await storage.createInvoice(req.body);
    res.status(201).json(invoice);
  });

  app.get(api.invoices.download.path, async (req, res) => {
    // Mock PDF download
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=invoice.pdf');
    res.send("PDF Content Mock"); // In real app, use pdfkit here
  });

  // === DASHBOARD ===
  app.get(api.dashboard.stats.path, async (req, res) => {
    const stats = await storage.getDashboardStats();
    res.json(stats);
  });

  return httpServer;
}
