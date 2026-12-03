import { paiseToRupees } from "./calculations";

/**
 * Chart and report data aggregation helpers for CREVANTA
 * Chart palette: #302735, #CE755D, #7E9C87, #C6A073, #826C7B, #B7A7B7
 */

/**
 * Aggregate payments into 12-month revenue series for the current year
 */
export function buildMonthlyRevenueSeries(payments = []) {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const currentYear = new Date().getFullYear();

  const monthlyMap = {};
  for (let i = 0; i < months.length; i++) {
    monthlyMap[months[i]] = 0;
  }

  payments.forEach((payment) => {
    if (!payment.paymentDate) return;
    const date = new Date(payment.paymentDate);
    if (!isNaN(date.getTime()) && date.getFullYear() === currentYear) {
      const monthName = months[date.getMonth()];
      monthlyMap[monthName] += paiseToRupees(payment.amount);
    }
  });

  return months.map((month) => ({
    month,
    revenue: monthlyMap[month],
  }));
}

/**
 * Build project status distribution using CREVANTA chart colors
 */
export function buildProjectStatusDistribution(projects = []) {
  const counts = {
    Planning: 0,
    "In Progress": 0,
    "On Hold": 0,
    Completed: 0,
    Cancelled: 0,
  };

  projects.forEach((project) => {
    if (counts[project.status] !== undefined) {
      counts[project.status] += 1;
    } else {
      counts[project.status] = 1;
    }
  });

  const colors = {
    Planning: "#C6A073",
    "In Progress": "#302735",
    "On Hold": "#B7A7B7",
    Completed: "#7E9C87",
    Cancelled: "#CE755D",
  };

  return Object.keys(counts)
    .filter((status) => counts[status] > 0)
    .map((status) => ({
      name: status,
      value: counts[status],
      color: colors[status] || "#826C7B",
    }));
}

/**
 * Aggregate collected earnings per client
 */
export function buildClientEarningsList(clients = [], projects = [], payments = []) {
  const projectClientMap = {};

  projects.forEach((project) => {
    const clientId =
      typeof project.client === "object"
        ? project.client._id?.toString()
        : project.client?.toString();

    if (clientId) {
      projectClientMap[project._id.toString()] = clientId;
    }
  });

  const clientRevenueMap = {};

  payments.forEach((payment) => {
    const projectId =
      typeof payment.project === "object"
        ? payment.project._id?.toString()
        : payment.project?.toString();

    const clientId = projectClientMap[projectId];
    if (clientId) {
      clientRevenueMap[clientId] =
        (clientRevenueMap[clientId] || 0) + (Number(payment.amount) || 0);
    }
  });

  return clients
    .map((client) => {
      const cId = client._id.toString();
      const totalPaise = clientRevenueMap[cId] || 0;

      return {
        clientId: cId,
        name: client.fullName,
        company: client.company || "Independent",
        totalEarnedPaise: totalPaise,
        totalEarnedRupees: paiseToRupees(totalPaise),
      };
    })
    .sort((a, b) => b.totalEarnedPaise - a.totalEarnedPaise);
}
