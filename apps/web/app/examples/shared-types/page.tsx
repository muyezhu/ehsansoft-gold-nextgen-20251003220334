import { Metadata } from "next";
import { SharedTypesExample } from "@/components/examples/shared-types-usage";

export const metadata: Metadata = {
  title: "Shared Types Example | MelliGold NextGen",
  description: "Example of shared TypeScript types between frontend and backend",
};

export default function SharedTypesPage() {
  return (
    <div className="container mx-auto py-10">
      <header className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Shared Types Example</h1>
        <p className="text-muted-foreground">
          This example demonstrates the use of shared TypeScript types between frontend and backend,
          ensuring consistent data models across the application.
        </p>
      </header>
      
      <main className="space-y-8">
        <section className="space-y-4">
          <h2 className="text-2xl font-semibold">Using Shared Types</h2>
          <div className="bg-muted/50 p-4 rounded-lg">
            <pre className="text-sm overflow-x-auto">
              <code>{`import { User, Order, Transaction } from "@melligold/typescript-config";

// Type-safe data
const user: User = {
  id: "user-123",
  email: "user@example.com",
  status: "active",
  // ...other properties
};

// API responses use the same types
const fetchOrders = async (): Promise<Order[]> => {
  const response = await fetch("/api/orders");
  const data = await response.json();
  return data; // Typed as Order[]
};`}</code>
            </pre>
          </div>
          <p className="text-sm text-muted-foreground">
            Using shared types ensures consistency between frontend and backend, reducing type errors and improving developer experience.
          </p>
        </section>
        
        <SharedTypesExample />
      </main>
    </div>
  );
} 