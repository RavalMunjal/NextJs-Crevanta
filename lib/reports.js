import { paiseToRupees } from "./calculations";

/**
 * Simple helper functions to prepare chart data from MongoDB records.
 */

// Build Jan-Dec monthly revenue totals for the current year
export function buildMonthlyRevenueSeries(payments = []) {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const currentYear = new Date().getFullYear();

  const totals = {};
  for (const month of months) {
    totals[month] = 0;
  }

  for (const payment of payments) {
    if (!payment.paymentDate) continue;
    const date = new Date(payment.paymentDate);
    if (!isNaN(date.getTime()) && date.getFullYear() === currentYear) {
      const monthName = months[date.getMonth()];
      totals[monthName] += paiseToRupees(payment.amount);
    }
  }

  return months.map((month) => ({
    month,
    revenue: totals[month],
  }));
}

// Count projects by status for the donut chart using CREVANTA colors
export function buildProjectStatusDistribution(projects = []) {
  const counts = {
    Planning: 0,
    "In Progress": 0,
    "On Hold": 0,
    Completed: 0,
    Cancelled: 0,
  };

  for (const project of projects) {
    if (counts[project.status] !== undefined) {
      counts[project.status] += 1;
    }
  }

  const colors = {
    Planning: "#C6A073",
    "In Progress": "#302735",
    "On Hold": "#B7A7B7",
    Completed: "#7E9C87",
    Cancelled: "#CE755D",
  };

  const result = [];
  for (const status of Object.keys(counts)) {
    if (counts[status] > 0) {
      result.push({
        name: status,
        value: counts[status],
        color: colors[status],
      });
    }
  }

  return result;
}

// Calculate total earned per client sorted highest first
export function buildClientEarningsList(clients = [], projects = [], payments = []) {
  const projectToClient = {};
  for (const project of projects) {
    const clientId = project.client?._id ? project.client._id.toString() : String(project.client || "");
    if (clientId) {
      projectToClient[project._id.toString()] = clientId;
    }
  }

  const earningsByClient = {};
  for (const payment of payments) {
    const projectId = payment.project?._id ? payment.project._id.toString() : String(payment.project || "");
    const clientId = projectToClient[projectId];
    if (clientId) {
      earningsByClient[clientId] = (earningsByClient[clientId] || 0) + (Number(payment.amount) || 0);
    }
  }

  const list = clients.map((client) => {
    const id = client._id.toString();
    const totalPaise = earningsByClient[id] || 0;
    return {
      clientId: id,
      name: client.fullName,
      company: client.company || "Independent",
      totalEarnedPaise: totalPaise,
      totalEarnedRupees: paiseToRupees(totalPaise),
    };
  });

  return list.sort((a, b) => b.totalEarnedPaise - a.totalEarnedPaise);
}
