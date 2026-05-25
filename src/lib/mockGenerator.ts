export interface EventInput {
  caseId: string;
  activity: string;
  timestamp: string;
  cost: number;
  resource: string;
  additionalAttributes: string;
}

export function generateMockEvents(numCases: number = 100): EventInput[] {
  const activities = [
    "Order Placed",
    "Payment Processed",
    "Inventory Allocated",
    "Quality Inspection",
    "Packaging Completed",
    "Shipped",
    "Delivered"
  ];

  const resources = {
    "Order Placed": ["Web Portal", "Customer Service Agent"],
    "Payment Processed": ["Stripe Gateway", "Billing Dept"],
    "Inventory Allocated": ["Warehouse WH-1", "Warehouse WH-2"],
    "Quality Inspection": ["Inspector Alice", "Inspector Bob"],
    "Packaging Completed": ["Packer Charles", "Packer Diana"],
    "Shipped": ["FedEx", "UPS", "DHL"],
    "Delivered": ["Courier Services"]
  };

  const locations = ["Chicago Hub", "Atlanta Facility", "LA Port", "NY Warehouse"];
  const categories = ["Electronics", "Home Goods", "Apparel", "Automotive"];

  const events: EventInput[] = [];
  const baseDate = new Date("2026-05-01T08:00:00.000Z");

  for (let i = 1; i <= numCases; i++) {
    const caseId = `SC-${10000 + i}`;
    
    // Choose a path variant
    // Variant 0: Normal flow (80%)
    // Variant 1: Rework flow with Quality rejection (15%)
    // Variant 2: Fast-track flow skipping Quality Inspection (5%)
    const variant = Math.random() < 0.8 ? 0 : Math.random() < 0.75 ? 1 : 2;
    
    let currentDate = new Date(baseDate.getTime() + Math.random() * 20 * 24 * 60 * 60 * 1000); // spread across 20 days
    const category = categories[Math.floor(Math.random() * categories.length)];
    const priority = Math.random() < 0.2 ? "High" : "Standard";
    
    const addEvent = (activity: string, customDelayHrs: number, costBase: number) => {
      // Add random time delay
      const delayMs = customDelayHrs * 60 * 60 * 1000 * (0.5 + Math.random() * 1.5);
      currentDate = new Date(currentDate.getTime() + delayMs);
      
      const rList = resources[activity as keyof typeof resources] || ["System"];
      const resource = rList[Math.floor(Math.random() * rList.length)];
      const location = locations[Math.floor(Math.random() * locations.length)];
      
      const additional = JSON.stringify({
        productCategory: category,
        priority: priority,
        facility: location,
      });

      events.push({
        caseId,
        activity,
        timestamp: currentDate.toISOString(),
        cost: Number((costBase * (0.8 + Math.random() * 0.4)).toFixed(2)),
        resource,
        additionalAttributes: additional
      });
    };

    // 1. Order Placed
    addEvent("Order Placed", 0.5, 5.00);

    // 2. Payment Processed
    addEvent("Payment Processed", 2, 2.50);

    // 3. Inventory Allocated
    // Introducing bottleneck: High volume backlog sometimes delays inventory allocation
    const invDelay = Math.random() < 0.3 ? 36 : 4; // 30% chance of a 36hr delay (bottleneck)
    addEvent("Inventory Allocated", invDelay, 10.00);

    // 4. Quality Inspection (unless variant 2)
    if (variant !== 2) {
      addEvent("Quality Inspection", 6, 15.00);

      // If rework flow, do packaging and inspection again
      if (variant === 1) {
        // Quality check failed -> Rework activity
        addEvent("Re-Verification Required", 12, 20.00);
        addEvent("Quality Inspection", 8, 15.00);
      }
    }

    // 5. Packaging Completed
    addEvent("Packaging Completed", 4, 8.00);

    // 6. Shipped
    // Bottleneck 2: Shipping carriers are slow on weekends or due to high demand
    const shipDelay = Math.random() < 0.25 ? 48 : 12; // 25% chance of a 48hr delay (bottleneck)
    addEvent("Shipped", shipDelay, 50.00);

    // 7. Delivered
    const deliveryDelay = priority === "High" ? 18 : 36;
    addEvent("Delivered", deliveryDelay, 25.00);
  }

  // Sort events chronologically to simulate a real event log stream
  return events.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
}

export function convertToCSV(events: EventInput[]): string {
  const headers = ["caseId", "activity", "timestamp", "cost", "resource", "additionalAttributes"];
  const csvRows = [headers.join(",")];

  for (const event of events) {
    const values = [
      event.caseId,
      `"${event.activity.replace(/"/g, '""')}"`,
      event.timestamp,
      event.cost.toString(),
      `"${event.resource.replace(/"/g, '""')}"`,
      `"${event.additionalAttributes.replace(/"/g, '""')}"`
    ];
    csvRows.push(values.join(","));
  }

  return csvRows.join("\n");
}
