import { useState } from "react";
import { useSalesOrders, useCreateSalesOrder, useUpdateSalesStatus } from "@/hooks/use-sales";
import { useCustomers } from "@/hooks/use-customers";
import { useProducts } from "@/hooks/use-products";
import { useCreateInvoice } from "@/hooks/use-invoices";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createSalesOrderSchema } from "@shared/routes";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Plus, Loader2, FileText, CheckCircle, Truck, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { z } from "zod";
import { format } from "date-fns";

export default function SalesPage() {
  const { data: orders, isLoading } = useSalesOrders();
  const updateStatusMutation = useUpdateSalesStatus();
  const createInvoiceMutation = useCreateInvoice();
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold tracking-tight">Sales Orders</h1>
          <p className="text-muted-foreground">Manage customer orders and dispatch</p>
        </div>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2 shadow-lg">
              <Plus className="h-4 w-4" /> New Order
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle>Create Sales Order</DialogTitle>
            </DialogHeader>
            <CreateOrderForm onSuccess={() => setIsCreateOpen(false)} />
          </DialogContent>
        </Dialog>
      </div>

      <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead>Order ID</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center">
                  <Loader2 className="h-6 w-6 animate-spin mx-auto text-primary" />
                </TableCell>
              </TableRow>
            ) : orders?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                  No orders found.
                </TableCell>
              </TableRow>
            ) : (
              orders?.map((order) => (
                <TableRow key={order.id}>
                  <TableCell className="font-mono">#{order.id.toString().padStart(4, '0')}</TableCell>
                  <TableCell className="font-medium">{order.customer?.name}</TableCell>
                  <TableCell>{order.orderDate ? format(new Date(order.orderDate), 'MMM dd, yyyy') : '-'}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={
                      order.status === 'pending' ? 'bg-yellow-50 text-yellow-700 border-yellow-200' :
                      order.status === 'approved' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                      'bg-green-50 text-green-700 border-green-200'
                    }>
                      {order.status.toUpperCase()}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-mono font-medium">
                    ${Number(order.totalAmount).toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      {order.status === 'pending' && (
                        <Button 
                          size="sm" 
                          variant="outline"
                          className="h-8 gap-1"
                          onClick={() => updateStatusMutation.mutate({ id: order.id, status: 'approved' })}
                        >
                          <CheckCircle className="h-3 w-3" /> Approve
                        </Button>
                      )}
                      {order.status === 'approved' && (
                        <>
                          <Button 
                            size="sm" 
                            variant="outline"
                            className="h-8 gap-1"
                            onClick={() => createInvoiceMutation.mutate(order.id)}
                          >
                            <FileText className="h-3 w-3" /> Invoice
                          </Button>
                          <Button 
                            size="sm" 
                            className="h-8 gap-1 bg-primary/90"
                            onClick={() => updateStatusMutation.mutate({ id: order.id, status: 'dispatched' })}
                          >
                            <Truck className="h-3 w-3" /> Dispatch
                          </Button>
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function CreateOrderForm({ onSuccess }: { onSuccess: () => void }) {
  const { data: customers } = useCustomers();
  const { data: products } = useProducts();
  const createMutation = useCreateSalesOrder();
  
  const form = useForm<z.infer<typeof createSalesOrderSchema>>({
    resolver: zodResolver(createSalesOrderSchema),
    defaultValues: {
      items: [{ productId: 0, quantity: 1 }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });

  function onSubmit(data: z.infer<typeof createSalesOrderSchema>) {
    createMutation.mutate(data, { onSuccess });
  }

  // Calculate total in real-time
  const watchItems = form.watch("items");
  const total = watchItems.reduce((sum, item) => {
    const product = products?.find(p => p.id === item.productId);
    return sum + (product ? Number(product.unitPrice) * item.quantity : 0);
  }, 0);

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="customerId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Customer</FormLabel>
              <Select 
                onValueChange={(val) => field.onChange(parseInt(val))}
                defaultValue={field.value?.toString()}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select customer" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {customers?.map((c) => (
                    <SelectItem key={c.id} value={c.id.toString()}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-medium">Order Items</h3>
            <Button 
              type="button" 
              variant="outline" 
              size="sm"
              onClick={() => append({ productId: 0, quantity: 1 })}
            >
              <Plus className="h-3 w-3 mr-1" /> Add Item
            </Button>
          </div>
          
          <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2">
            {fields.map((field, index) => (
              <div key={field.id} className="flex gap-2 items-end bg-slate-50 p-3 rounded-lg border">
                <FormField
                  control={form.control}
                  name={`items.${index}.productId`}
                  render={({ field }) => (
                    <FormItem className="flex-1">
                      <FormLabel className="text-xs">Product</FormLabel>
                      <Select 
                        onValueChange={(val) => field.onChange(parseInt(val))}
                        value={field.value?.toString()}
                      >
                        <FormControl>
                          <SelectTrigger className="h-9">
                            <SelectValue placeholder="Select product" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {products?.map((p) => (
                            <SelectItem key={p.id} value={p.id.toString()}>
                              {p.name} (${Number(p.unitPrice).toFixed(2)})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name={`items.${index}.quantity`}
                  render={({ field }) => (
                    <FormItem className="w-24">
                      <FormLabel className="text-xs">Qty</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          min="1"
                          {...field}
                          onChange={e => field.onChange(parseInt(e.target.value))}
                          className="h-9"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <Button 
                  type="button" 
                  variant="ghost" 
                  size="icon"
                  className="h-9 w-9 text-destructive hover:text-destructive hover:bg-destructive/10"
                  onClick={() => remove(index)}
                  disabled={fields.length === 1}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-between items-center pt-4 border-t">
          <div className="text-lg font-bold">
            Total: ${total.toFixed(2)}
          </div>
          <Button type="submit" disabled={createMutation.isPending}>
            {createMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Create Order
          </Button>
        </div>
      </form>
    </Form>
  );
}
