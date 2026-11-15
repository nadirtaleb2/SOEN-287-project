const fs = require("fs");
const path = require("path");

const dataDirectory = path.join(__dirname, "data");
const ticketsFile = path.join(dataDirectory, "tickets.json");
const ticketCategories = ["Bug", "Feature request", "Usability", "Other"];
const ticketStatuses = ["New", "In Review", "Planned", "Completed"];

function readTickets() {
  if (!fs.existsSync(ticketsFile)) {
    return [];
  }

  // Preserve malformed existing files instead of silently replacing saved feedback.
  const tickets = JSON.parse(fs.readFileSync(ticketsFile, "utf8"));
  if (!Array.isArray(tickets) || tickets.some(function (ticket) {
    return !ticket || typeof ticket.id !== "string" || ticket.id.length === 0 ||
      typeof ticket.ownerId !== "string" || ticket.ownerId.length === 0 ||
      typeof ticket.message !== "string" || ticket.message.trim().length < 10 ||
      ticket.message.length > 2000 || !ticketCategories.includes(ticket.category) ||
      !ticketStatuses.includes(ticket.status) || typeof ticket.createdAt !== "string" ||
      Number.isNaN(Date.parse(ticket.createdAt)) || !ticket.ai || ticket.ai.state !== "not_analyzed";
  })) {
    throw new Error("The local ticket file has an invalid format.");
  }
  return tickets;
}

function saveTicket(ticket) {
  // Keep read/append/write together, without an async wait, for this single-process demo.
  const tickets = readTickets();
  tickets.push(ticket);
  fs.mkdirSync(dataDirectory, { recursive: true });
  const temporaryFile = ticketsFile + ".tmp";

  try {
    fs.writeFileSync(temporaryFile, JSON.stringify(tickets, null, 2) + "\n", { mode: 0o600 });
    fs.renameSync(temporaryFile, ticketsFile);
  } catch (error) {
    if (fs.existsSync(temporaryFile)) {
      fs.unlinkSync(temporaryFile);
    }
    throw error;
  }
}

module.exports = { readTickets, saveTicket, ticketCategories };
