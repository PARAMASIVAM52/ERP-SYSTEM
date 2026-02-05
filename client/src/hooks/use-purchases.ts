import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, createPurchaseOrderSchema } from "@shared/routes";
import { type PurchaseOrder, type Supplier, type Grn, insertGrnSchema } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { z } from "zod";

type CreatePurchaseOrder = z.infer<typeof createPurchaseOrderSchema>;
type InsertGrn = z.infer<typeof insertGrnSchema>;

export type PurchaseOrderWithDetails = PurchaseOrder & {
  supplier: Supplier;
};

export function usePurchaseOrders() {
  return useQuery({
    queryKey: [api.purchaseOrders.list.path],
    queryFn: async () => {
      const res = await fetch(api.purchaseOrders.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch purchase orders");
      return await res.json() as PurchaseOrderWithDetails[];
    },
  });
}

export function useCreatePurchaseOrder() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: CreatePurchaseOrder) => {
      const res = await apiRequest(
        api.purchaseOrders.create.method,
        api.purchaseOrders.create.path,
        data
      );
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.purchaseOrders.list.path] });
      toast({ title: "Success", description: "Purchase order created" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });
}

export function useCreateGrn() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: InsertGrn) => {
      const res = await apiRequest(
        api.grns.create.method,
        api.grns.create.path,
        data
      );
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.purchaseOrders.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.products.list.path] }); // Stock updates
      toast({ title: "Success", description: "Goods received & stock updated" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });
}
