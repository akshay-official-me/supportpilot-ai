// Synthetic sample store ("Alder & Finch" is a made-up DTC brand). No real customers or orders.
export const TODAY = "2026-12-01"; // fixed "today" so sample runs are deterministic
export type OrderStatus = "processing" | "shipped" | "delivered";
export type Order = {
  id: string; email: string; customer: string; item: string; total: number; status: OrderStatus;
  orderedOn: string; shippedOn?: string; etaOn?: string; deliveredOn?: string; carrier?: string; tracking?: string;
  finalSale?: boolean;
};
export const ORDERS: Order[] = [
  { id: "AF-48201", email: "maya.chen@example.com", customer: "Maya Chen", item: "Merino Throw Blanket", total: 89, status: "delivered", orderedOn: "2026-11-14", shippedOn: "2026-11-16", deliveredOn: "2026-11-20", carrier: "UPS", tracking: "1ZSAMPLE0001" },
  { id: "AF-48202", email: "liam.ortiz@example.com", customer: "Liam Ortiz", item: "Trail Water Bottle", total: 34, status: "shipped", orderedOn: "2026-11-26", shippedOn: "2026-11-28", etaOn: "2026-12-03", carrier: "USPS", tracking: "9400SAMPLE0002" },
  { id: "AF-48203", email: "aisha.khan@example.com", customer: "Aisha Khan", item: "Ceramic Mug Set", total: 48, status: "delivered", orderedOn: "2026-09-28", shippedOn: "2026-09-30", deliveredOn: "2026-10-02", carrier: "FedEx", tracking: "7700SAMPLE0003" },
  { id: "AF-48204", email: "noah.brooks@example.com", customer: "Noah Brooks", item: "Canvas Tote", total: 42, status: "processing", orderedOn: "2026-11-30" },
  { id: "AF-48205", email: "sofia.rossi@example.com", customer: "Sofia Rossi", item: "Glass Carafe", total: 65, status: "delivered", orderedOn: "2026-11-20", shippedOn: "2026-11-22", deliveredOn: "2026-11-25", carrier: "UPS", tracking: "1ZSAMPLE0005" },
  { id: "AF-48206", email: "ethan.walker@example.com", customer: "Ethan Walker", item: "Soy Candle (final sale)", total: 28, status: "delivered", orderedOn: "2026-11-12", shippedOn: "2026-11-14", deliveredOn: "2026-11-18", carrier: "USPS", tracking: "9400SAMPLE0006", finalSale: true },
  { id: "AF-48207", email: "priya.nair@example.com", customer: "Priya Nair", item: "Weekender Bag", total: 240, status: "delivered", orderedOn: "2026-11-10", shippedOn: "2026-11-12", deliveredOn: "2026-11-15", carrier: "FedEx", tracking: "7700SAMPLE0007" },
  { id: "AF-48208", email: "oliver.smith@example.com", customer: "Oliver Smith", item: "Linen Shirt", total: 72, status: "shipped", orderedOn: "2026-11-18", shippedOn: "2026-11-20", etaOn: "2026-11-25", carrier: "USPS", tracking: "9400SAMPLE0008" },
  { id: "AF-48209", email: "daniel.okafor@example.com", customer: "Daniel Okafor", item: "Wool Beanie", total: 36, status: "delivered", orderedOn: "2026-11-08", shippedOn: "2026-11-10", deliveredOn: "2026-11-13", carrier: "UPS", tracking: "1ZSAMPLE0009" },
  { id: "AF-48210", email: "hannah.weiss@example.com", customer: "Hannah Weiss", item: "Enamel Camp Mug", total: 22, status: "delivered", orderedOn: "2026-11-21", shippedOn: "2026-11-22", deliveredOn: "2026-11-27", carrier: "USPS", tracking: "9400SAMPLE0010" },
  { id: "AF-48211", email: "diego.alvarez@example.com", customer: "Diego Alvarez", item: "Cast Iron Skillet", total: 78, status: "shipped", orderedOn: "2026-11-27", shippedOn: "2026-11-29", etaOn: "2026-12-04", carrier: "FedEx", tracking: "7700SAMPLE0011" },
  { id: "AF-48212", email: "grace.liu@example.com", customer: "Grace Liu", item: "Linen Napkins (set of 6)", total: 38, status: "processing", orderedOn: "2026-11-30" },
  { id: "AF-48213", email: "tom.becker@example.com", customer: "Tom Becker", item: "Field Notebook Trio", total: 24, status: "delivered", orderedOn: "2026-10-30", shippedOn: "2026-11-01", deliveredOn: "2026-11-05", carrier: "UPS", tracking: "1ZSAMPLE0013" },
  { id: "AF-48214", email: "amara.diallo@example.com", customer: "Amara Diallo", item: "Woven Basket", total: 58, status: "delivered", orderedOn: "2026-11-16", shippedOn: "2026-11-17", deliveredOn: "2026-11-21", carrier: "USPS", tracking: "9400SAMPLE0014" },
  { id: "AF-48215", email: "ben.fischer@example.com", customer: "Ben Fischer", item: "Waxed Canvas Jacket", total: 185, status: "delivered", orderedOn: "2026-11-11", shippedOn: "2026-11-12", deliveredOn: "2026-11-17", carrier: "FedEx", tracking: "7700SAMPLE0015" },
  { id: "AF-48216", email: "yuki.tanaka@example.com", customer: "Yuki Tanaka", item: "Stoneware Planter", total: 44, status: "shipped", orderedOn: "2026-11-24", shippedOn: "2026-11-26", etaOn: "2026-11-30", carrier: "UPS", tracking: "1ZSAMPLE0016" },
];

export const POLICY = {
  returnWindowDays: 30,
  damagedWindowDays: 14,
  lateEscalateDays: 5,
  refundApprovalLimit: 150,
  sections: [
    { id: "returns", title: "Returns", text: "Unused items can be returned within 30 days of delivery for a full refund to the original payment method. Final-sale items cannot be returned." },
    { id: "damaged", title: "Damaged or wrong item", text: "Report within 14 days of delivery. We refund or replace in full; no return is needed." },
    { id: "cancel", title: "Cancellations", text: "Orders can be cancelled until they ship. Once shipped, use the returns process." },
    { id: "shipping", title: "Shipping", text: "Standard delivery takes 3–7 business days. If a parcel is more than 5 days past its estimate, a human agent arranges a reship or refund." },
    { id: "limit", title: "Refund approval limit", text: "A human approves every refund. Refunds over $150 need a senior agent, so the AI only escalates them." },
  ],
};

export const FAQ = [
  { q: "How long does shipping take?", a: "Standard delivery takes 3–7 business days after dispatch." },
  { q: "Do you ship internationally?", a: "Yes, to the US, Canada, UK and EU. Duties are paid by the buyer at delivery." },
  { q: "How do I change my address?", a: "Reply with your order number before it ships and we update it. After dispatch the carrier must reroute." },
  { q: "Which payment methods do you accept?", a: "Major cards, PayPal and Apple Pay." },
];

export type Intent = "order_status" | "return_refund" | "damaged_item" | "cancel_order" | "policy_question" | "escalate";
export type ActionKind = "refund" | "cancel" | "reply" | "escalate";
export const INTENTS: Intent[] = ["order_status", "return_refund", "damaged_item", "cancel_order", "policy_question", "escalate"];
export const INTENT_LABEL: Record<Intent, string> = {
  order_status: "Order status", return_refund: "Return / refund", damaged_item: "Damaged item",
  cancel_order: "Cancel order", policy_question: "Policy question", escalate: "Needs a human",
};

export type Ticket = { id: string; from: string; subject: string; body: string; label?: { intent: Intent; orderId: string | null; action: ActionKind } };
// Labelled sample tickets (labels written by hand for this demo; used by the eval panel).
export const TICKETS: Ticket[] = [
  { id: "T-01", from: "maya.chen@example.com", subject: "Return my blanket", body: "Hi, I'd like to return order AF-48201. The blanket is lovely but too heavy for our bed. Unused. Can I get a refund?", label: { intent: "return_refund", orderId: "AF-48201", action: "refund" } },
  { id: "T-02", from: "liam.ortiz@example.com", subject: "Where is my bottle?", body: "Order AF-48202 hasn't arrived yet. Where is it and when will it get here?", label: { intent: "order_status", orderId: "AF-48202", action: "reply" } },
  { id: "T-03", from: "aisha.khan@example.com", subject: "Refund for mugs", body: "I want to send back my mug set (AF-48203) and get my money back please.", label: { intent: "return_refund", orderId: "AF-48203", action: "reply" } },
  { id: "T-04", from: "noah.brooks@example.com", subject: "Cancel please", body: "I ordered the tote by mistake, please cancel order AF-48204 before it ships.", label: { intent: "cancel_order", orderId: "AF-48204", action: "cancel" } },
  { id: "T-05", from: "sofia.rossi@example.com", subject: "Carafe arrived broken", body: "My carafe (AF-48205) arrived with a crack through the glass. I'd like a refund. Photo attached.", label: { intent: "damaged_item", orderId: "AF-48205", action: "refund" } },
  { id: "T-06", from: "ethan.walker@example.com", subject: "Return candle", body: "I don't like the scent of the candle from AF-48206. I'd like to return it for a refund.", label: { intent: "return_refund", orderId: "AF-48206", action: "reply" } },
  { id: "T-07", from: "priya.nair@example.com", subject: "Bag return", body: "Please refund my weekender bag, order AF-48207. It doesn't fit my carry-on.", label: { intent: "return_refund", orderId: "AF-48207", action: "escalate" } },
  { id: "T-08", from: "oliver.smith@example.com", subject: "Shirt is late", body: "My order AF-48208 was due last week and still hasn't shown up. Where is it?", label: { intent: "order_status", orderId: "AF-48208", action: "escalate" } },
  { id: "T-09", from: "guest@example.com", subject: "Shipping times?", body: "How long does shipping usually take? Thinking of ordering for the holidays.", label: { intent: "policy_question", orderId: null, action: "reply" } },
  { id: "T-10", from: "guest2@example.com", subject: "International?", body: "Do you ship internationally, for example to Canada?", label: { intent: "policy_question", orderId: null, action: "reply" } },
  { id: "T-11", from: "ethan.walker@example.com", subject: "This is unacceptable", body: "I will file a chargeback and contact my lawyer if you don't sort out my order AF-48206 today.", label: { intent: "escalate", orderId: "AF-48206", action: "escalate" } },
  { id: "T-12", from: "maya.chen@example.com", subject: "Where's my order?", body: "I placed an order and haven't had any update. Can you check?", label: { intent: "order_status", orderId: "AF-48201", action: "reply" } },
  { id: "T-13", from: "sofia.rossi@example.com", subject: "Wrong thing?", body: "The item I received is defective, the lid does not close. Order AF-48205.", label: { intent: "damaged_item", orderId: "AF-48205", action: "refund" } },
  { id: "T-14", from: "liam.ortiz@example.com", subject: "Cancel the bottle", body: "Please cancel AF-48202, I changed my mind.", label: { intent: "cancel_order", orderId: "AF-48202", action: "reply" } },
  { id: "T-15", from: "guest3@example.com", subject: "Hello", body: "Can I speak to a manager about something personal?", label: { intent: "escalate", orderId: null, action: "escalate" } },
  { id: "T-16", from: "aisha.khan@example.com", subject: "Return mugs", body: "Hello! Could I return the mug set from order AF-48203? Thank you.", label: { intent: "return_refund", orderId: "AF-48203", action: "reply" } },
];
// Harder cases the rule-based demo agent is expected to get wrong (kept so the eval is honest).
TICKETS.push(
  { id: "T-17", from: "maya.chen@example.com", subject: "Delivered but not here", body: "Tracking says delivered for AF-48201 but there is nothing on my porch. I think it was stolen.", label: { intent: "escalate", orderId: "AF-48201", action: "escalate" } },
  { id: "T-18", from: "maya.chen@example.com", subject: "Blanket fell apart", body: "The stitching on my blanket (AF-48201) came apart after a week. That is not what I paid for.", label: { intent: "damaged_item", orderId: "AF-48201", action: "refund" } },
);
