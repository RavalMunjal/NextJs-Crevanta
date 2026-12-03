import connectToDatabase from "@/lib/mongodb";
import Client from "@/models/Client";
import Project from "@/models/Project";
import Payment from "@/models/Payment";
import { jsonResponse, isValidEmail, isValidPhone } from "@/lib/utils";
import { logActivity } from "@/lib/activity";
import { calculateBalance } from "@/lib/calculations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/clients
 * Fetch all clients with optional search, filter, and per-client billing summary
 */
export async function GET(request) {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const filter = searchParams.get("filter") || "all";

    const query = {};
    if (search.trim()) {
      query.$or = [
        { fullName: { $regex: search.trim(), $options: "i" } },
        { company: { $regex: search.trim(), $options: "i" } },
        { email: { $regex: search.trim(), $options: "i" } },
      ];
    }

    if (filter === "company") {
      query.company = { $ne: "" };
    } else if (filter === "individual") {
      query.company = "";
    }

    const [clients, projects, payments] = await Promise.all([
      Client.find(query).sort({ createdAt: -1 }).lean(),
      Project.find().select("client agreedAmount status").lean(),
      Payment.find().select("project amount").lean(),
    ]);

    // Attach per-client project and financial summary
    let enrichedClients = clients.map((client) => {
      const clientId = client._id.toString();
      const clientProjects = projects.filter(
        (p) => p.client && p.client.toString() === clientId
      );
      const clientProjectIds = new Set(clientProjects.map((p) => p._id.toString()));
      const clientPayments = payments.filter(
        (pmt) => pmt.project && clientProjectIds.has(pmt.project.toString())
      );

      const totalAgreed = clientProjects.reduce(
        (sum, p) => sum + (Number(p.agreedAmount) || 0),
        0
      );
      const summary = calculateBalance(totalAgreed, clientPayments);

      return {
        ...client,
        projectCount: clientProjects.length,
        totalAgreedPaise: summary.agreedAmount,
        totalPaidPaise: summary.totalPaid,
        outstandingPaise: summary.outstanding,
      };
    });

    if (filter === "withProjects") {
      enrichedClients = enrichedClients.filter((c) => c.projectCount > 0);
    } else if (filter === "withOutstanding") {
      enrichedClients = enrichedClients.filter((c) => c.outstandingPaise > 0);
    }

    return jsonResponse(true, "Clients fetched successfully", enrichedClients);
  } catch (error) {
    console.error("GET /api/clients error:", error);
    return jsonResponse(false, error.message || "Failed to fetch clients", null, 500);
  }
}

/**
 * POST /api/clients
 * Create a new client record
 */
export async function POST(request) {
  try {
    await connectToDatabase();

    const body = await request.json();
    const { fullName, email, phone, company, address, notes } = body;

    if (!fullName || !fullName.trim()) {
      return jsonResponse(false, "Full name is required", null, 400);
    }

    if (!isValidEmail(email)) {
      return jsonResponse(false, "Please provide a valid email address", null, 400);
    }

    if (!isValidPhone(phone)) {
      return jsonResponse(false, "Phone number must contain 7 to 15 digits", null, 400);
    }

    const newClient = await Client.create({
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      phone: (phone || "").trim(),
      company: (company || "").trim(),
      address: (address || "").trim(),
      notes: (notes || "").trim(),
    });

    await logActivity({
      title: "Client Created",
      description: `Added client "${newClient.fullName}" (${newClient.company || "Individual"})`,
      type: "CLIENT_CREATED",
    });

    return jsonResponse(true, "Client created successfully", newClient, 201);
  } catch (error) {
    console.error("POST /api/clients error:", error);
    return jsonResponse(false, error.message || "Failed to create client", null, 500);
  }
}
