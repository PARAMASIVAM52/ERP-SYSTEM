import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, createSalesOrderSchema } from "@shared/routes";
import { type SalesOrder, type Customer } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { z } from "zod";

type CreateSalesOrder = z.infer<typeof createSalesOrderSchema>;

export type SalesOrderWithDetails = SalesOrder & {
  customer: Customer;
  items: any[];
};

export function useSalesOrders() {
  return useQuery({
    queryKey: [api.salesOrders.list.path],
    queryFn: async () => {
      const res = await fetch(api.salesOrders.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch sales orders");
      return await res.json() as SalesOrderWithDetails[];
    },
  });
}

export function useCreateSalesOrder() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: CreateSalesOrder) => {
      const res = await apiRequest(
        api.salesOrders.create.method,
        api.salesOrders.create.path,
        data
      );
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.salesOrders.list.path] });
      toast({ title: "Success", description: "Sales order created successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });
}

export function useUpdateSalesStatus() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, status }: { id: number; status: "pending" | "approved" | "dispatched" }) => {
      const url = buildUrl(api.salesOrders.updateStatus.path, { id });
      const res = await apiRequest(
        api.salesOrders.updateStatus.method,
        url,
        { status }
      );
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.salesOrders.list.path] });
      toast({ title: "Updated", description: "Order status updated" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });
}
