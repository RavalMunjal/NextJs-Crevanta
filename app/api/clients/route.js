import connectToDatabase from "@/lib/mongodb";
import Client from "@/models/Client";
import Project from "@/models/Project";
import Payment from "@/models/Payment";
import { jsonResponse, isValidEmail, isValidPhone } from "@/lib/utils";
import { logActivity } from "@/lib/activity";
import { calculateBalance } from "@/lib/calculations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/clients - Fetch clients with search, filter, and billing totals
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

    if (filter === "company") query.company = { $ne: "" };
    if (filter === "individual") query.company = "";

    const clients = await Client.find(query).sort({ createdAt: -1 });
    const allProjects = await Project.find();
    const allPayments = await Payment.find();

    // Calculate project count and payment totals for each client
    const result = [];
    for (const client of clients) {
      const clientId = client._id.toString();
      const clientProjects = allProjects.filter(
        (p) => String(p.client) === clientId
      );

      const clientProjectIds = clientProjects.map((p) => p._id.toString());
      const clientPayments = allPayments.filter((pmt) =>
        clientProjectIds.includes(String(pmt.project))
      );

      let totalAgreed = 0;
      for (const proj of clientProjects) {
        totalAgreed += Number(proj.agreedAmount) || 0;
      }

      const balance = calculateBalance(totalAgreed, clientPayments);
      const clientObj = client.toObject();
      clientObj.projectCount = clientProjects.length;
      clientObj.totalAgreedPaise = balance.agreedAmount;
      clientObj.totalPaidPaise = balance.totalPaid;
      clientObj.outstandingPaise = balance.outstanding;

      if (filter === "withProjects" && clientObj.projectCount === 0) continue;
      if (filter === "withOutstanding" && clientObj.outstandingPaise === 0) continue;

      result.push(clientObj);
    }

    return jsonResponse(true, "Clients fetched successfully", result);
  } catch (error) {
    console.error("GET /api/clients error:", error);
    return jsonResponse(false, error.message || "Failed to fetch clients", null, 500);
  }
}

// POST /api/clients - Create a new client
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
